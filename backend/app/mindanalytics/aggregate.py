"""Agrégation anonyme (calcul pur, sans base de données : testable isolément).

Règles de confidentialité (D-008, D-029) :
- un groupe de moins de `min_size` participants n'est jamais affiché (valeur None, `masked`) ;
- si la population de la période est sous le seuil, aucun indicateur n'est produit ;
- chaque participant compte une seule fois par groupe (sa dernière évaluation de la période),
  pour qu'une personne qui répond souvent ne pèse pas plus que les autres ;
- facultés : les petits groupes sont regroupés dans « Autres facultés » ; si ce regroupement
  reste sous le seuil, le plus petit groupe visible y est ajouté (suppression secondaire),
  sinon sa moyenne pourrait être déduite par différence avec la moyenne générale.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from app.mindprofile.scoring import DIFFICULTY_DIMENSIONS, level_for, needs_support

DIMENSIONS = ("stress", "procrastination", "motivation", "organisation")
PERIODS = {"30j": (30, 4), "90j": (90, 3), "12m": (365, 12)}  # durée en jours, nombre de tranches
OTHER_FACULTIES = "Autres facultés (regroupées)"
NO_FACULTY = "Non renseignée"
_MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]


@dataclass(frozen=True)
class Snapshot:
    """Résultats d'une évaluation terminée d'un participant éligible."""

    participant_id: uuid.UUID
    completed_at: datetime
    scores: dict[str, float]
    faculty: str | None = None


@dataclass(frozen=True)
class Attribution:
    """Conseil attribué à un participant éligible, avec son éventuel retour."""

    participant_id: uuid.UUID
    created_at: datetime
    code: str
    title: str
    feedback: str | None


@dataclass
class Window:
    start: datetime
    end: datetime

    def contains(self, moment: datetime) -> bool:
        return self.start <= moment < self.end


@dataclass
class Report:
    period: str
    min_group_size: int
    enough_data: bool
    kpis: dict = field(default_factory=dict)
    trends: list[dict] = field(default_factory=list)
    main_difficulty: list[dict] = field(default_factory=list)
    average_scores: list[dict] = field(default_factory=list)
    recommendations: list[dict] = field(default_factory=list)
    by_faculty: list[dict] = field(default_factory=list)


def as_utc(moment: datetime) -> datetime:
    """SQLite renvoie des dates sans fuseau : elles sont en UTC."""
    return moment.replace(tzinfo=timezone.utc) if moment.tzinfo is None else moment.astimezone(timezone.utc)


def windows(period: str, now: datetime) -> tuple[Window, Window]:
    days, _ = PERIODS[period]
    end = as_utc(now)
    current = Window(end - timedelta(days=days), end)
    return current, Window(current.start - timedelta(days=days), current.start)


def _pct(part: int, total: int) -> int | None:
    return round(part * 100 / total) if total else None


def _latest_per_participant(snapshots: list[Snapshot]) -> list[Snapshot]:
    latest: dict[uuid.UUID, Snapshot] = {}
    for s in snapshots:
        if s.participant_id not in latest or s.completed_at > latest[s.participant_id].completed_at:
            latest[s.participant_id] = s
    return list(latest.values())


def _mean_scores(snapshots: list[Snapshot]) -> dict[str, int | None]:
    out: dict[str, int | None] = {}
    for dim in DIMENSIONS:
        values = [s.scores[dim] for s in snapshots if dim in s.scores]
        out[dim] = round(sum(values) / len(values)) if values else None
    return out


def main_difficulty_of(scores: dict[str, float]) -> str:
    """Dimension qui demande le plus d'accompagnement, ou « none » s'il n'y en a aucune."""
    best, best_key = "none", (0, -1.0)
    for dim in DIMENSIONS:
        if dim not in scores:
            continue
        need = needs_support(dim, level_for(scores[dim]))
        intensity = scores[dim] if dim in DIFFICULTY_DIMENSIONS else 100 - scores[dim]
        if need > 0 and (need, intensity) > best_key:
            best, best_key = dim, (need, intensity)
    return best


def _kpis(snaps: list[Snapshot], attributions: list[Attribution], min_size: int) -> dict[str, int | None]:
    participants = {s.participant_id for s in snaps}
    if len(participants) < min_size:
        return {"participants": None, "assessments": None, "useful_rate": None, "retake_rate": None}
    per_participant: dict[uuid.UUID, int] = defaultdict(int)
    for s in snaps:
        per_participant[s.participant_id] += 1
    rated = [a for a in attributions if a.feedback]
    raters = {a.participant_id for a in rated}
    useful = sum(1 for a in rated if a.feedback == "useful")
    return {
        "participants": len(participants),
        "assessments": len(snaps),
        "useful_rate": _pct(useful, len(rated)) if len(raters) >= min_size else None,
        "retake_rate": _pct(sum(1 for n in per_participant.values() if n >= 2), len(participants)),
    }


def _trend_label(period: str, start: datetime, end: datetime) -> str:
    if period == "30j":
        return f"Sem. du {start.day:02d}/{start.month:02d}"
    middle = start + (end - start) / 2
    return f"{_MONTHS[middle.month - 1]} {middle.year % 100:02d}" if period == "12m" else _MONTHS[middle.month - 1]


def _trends(period: str, window: Window, snaps: list[Snapshot], min_size: int) -> list[dict]:
    _, count = PERIODS[period]
    step = (window.end - window.start) / count
    out = []
    for i in range(count):
        bucket = Window(window.start + step * i, window.start + step * (i + 1))
        latest = _latest_per_participant([s for s in snaps if bucket.contains(s.completed_at)])
        masked = len(latest) < min_size
        means = {d: None for d in DIMENSIONS} if masked else _mean_scores(latest)
        out.append(
            {
                "label": _trend_label(period, bucket.start, bucket.end),
                "participants": None if masked else len(latest),
                "masked": masked,
                **means,
            }
        )
    return out


def _by_faculty(latest: list[Snapshot], min_size: int) -> list[dict]:
    groups: dict[str, list[Snapshot]] = defaultdict(list)
    for s in latest:
        groups[(s.faculty or "").strip() or NO_FACULTY].append(s)

    visible = {name: members for name, members in groups.items() if len(members) >= min_size}
    others = [s for name, members in groups.items() if name not in visible for s in members]
    # Suppression secondaire : le regroupement « Autres » doit lui-même atteindre le seuil
    while others and len(others) < min_size and visible:
        smallest = min(visible, key=lambda n: (len(visible[n]), n))
        others.extend(visible.pop(smallest))

    rows = [
        {"faculty": name, "participants": len(members), "stress": _mean_scores(members)["stress"], "masked": False}
        for name, members in sorted(visible.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    ]
    if others:
        masked = len(others) < min_size
        rows.append(
            {
                "faculty": OTHER_FACULTIES,
                "participants": None if masked else len(others),
                "stress": None if masked else _mean_scores(others)["stress"],
                "masked": masked,
            }
        )
    return rows


def _recommendations(attributions: list[Attribution], min_size: int) -> list[dict]:
    by_code: dict[str, list[Attribution]] = defaultdict(list)
    for a in attributions:
        by_code[a.code].append(a)
    rows = []
    for code, items in by_code.items():
        people = {a.participant_id for a in items}
        rated = [a for a in items if a.feedback]
        raters = {a.participant_id for a in rated}
        masked = len(people) < min_size
        rows.append(
            {
                "code": code,
                "title": items[0].title,
                "participants": None if masked else len(people),
                "useful_rate": None
                if masked or len(raters) < min_size
                else _pct(sum(1 for a in rated if a.feedback == "useful"), len(rated)),
                "masked": masked,
            }
        )
    rows.sort(key=lambda r: (r["masked"], -(r["participants"] or 0), r["title"]))
    return rows


def build_report(
    period: str,
    now: datetime,
    snapshots: list[Snapshot],
    attributions: list[Attribution],
    min_size: int,
) -> Report:
    if period not in PERIODS:
        raise ValueError(f"période inconnue : {period}")
    current, previous = windows(period, now)
    snaps = [s for s in snapshots if current.contains(as_utc(s.completed_at))]
    snaps = [Snapshot(s.participant_id, as_utc(s.completed_at), s.scores, s.faculty) for s in snaps]
    prev_snaps = [s for s in snapshots if previous.contains(as_utc(s.completed_at))]
    attrs = [a for a in attributions if current.contains(as_utc(a.created_at))]
    prev_attrs = [a for a in attributions if previous.contains(as_utc(a.created_at))]

    kpis = _kpis(snaps, attrs, min_size)
    report = Report(period=period, min_group_size=min_size, enough_data=kpis["participants"] is not None)
    previous_kpis = _kpis(prev_snaps, prev_attrs, min_size)
    report.kpis = {
        **kpis,
        "delta": {
            k: (kpis[k] - previous_kpis[k]) if kpis[k] is not None and previous_kpis[k] is not None else None
            for k in kpis
        },
    }
    report.trends = _trends(period, current, snaps, min_size)
    if not report.enough_data:
        return report

    latest = _latest_per_participant(snaps)
    counts: dict[str, int] = defaultdict(int)
    for s in latest:
        counts[main_difficulty_of(s.scores)] += 1
    report.main_difficulty = sorted(
        ({"dimension": d, "share": _pct(n, len(latest))} for d, n in counts.items()),
        key=lambda r: (r["dimension"] == "none", -r["share"]),
    )
    means = _mean_scores(latest)
    report.average_scores = [{"dimension": d, "score": means[d]} for d in DIMENSIONS if means[d] is not None]
    report.recommendations = _recommendations(attrs, min_size)
    report.by_faculty = _by_faculty(latest, min_size)
    return report
