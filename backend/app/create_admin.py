"""Crée un compte administrateur (MindAnalytics).

Usage : python -m app.create_admin admin@exemple.tn Prénom
Le mot de passe est demandé dans le terminal, sans affichage, et n'est jamais journalisé.
"""

import getpass
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import User
from app.services.accounts import normalize_email


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 1
    email, first_name = normalize_email(sys.argv[1]), sys.argv[2].strip()
    password = getpass.getpass("Mot de passe (12 caractères minimum) : ")
    if len(password) < 12:
        print("Mot de passe trop court.")
        return 1
    if getpass.getpass("Confirmer le mot de passe : ") != password:
        print("Les mots de passe ne correspondent pas.")
        return 1
    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.email == email)):
            print("Un compte existe déjà avec cette adresse.")
            return 1
        # Pas de participant : un administrateur n'a pas de données d'analyse
        db.add(User(email=email, first_name=first_name, password_hash=hash_password(password), role="admin"))
        db.commit()
    print(f"Administrateur créé : {email}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
