
# from sqlalchemy import (
#     Column,
#     Integer,
#     String,
#     Boolean,
#     DateTime,
#     ForeignKey,
#     CheckConstraint,
#     UniqueConstraint,
#     func
# )

# from app.db.base import Base


# class User(Base):

#     __tablename__ = "users"

#     __table_args__ = (
#         CheckConstraint(
#             "role IN ('hospital_admin', 'patient')",
#             name="check_user_role"
#         ),
#         UniqueConstraint(
#             "patient_id",
#             name="uq_user_patient"
#         ),
#     )

#     id = Column(
#         Integer,
#         primary_key=True,
#         index=True
#     )

#     full_name = Column(
#         String(255),
#         nullable=False
#     )

#     email = Column(
#         String(255),
#         nullable=False,
#         unique=True,
#         index=True
#     )

#     password_hash = Column(
#         String(255),
#         nullable=False
#     )

#     role = Column(
#         String(30),
#         nullable=False
#     )

#     hospital_id = Column(
#         Integer,
#         ForeignKey("hospitals.id"),
#         nullable=False,
#         index=True
#     )

#     patient_id = Column(
#         Integer,
#         ForeignKey("patients.id"),
#         nullable=True,
#         unique=True
#     )

#     is_active = Column(
#         Boolean,
#         default=True,
#         nullable=False
#     )

#     created_at = Column(
#         DateTime(timezone=True),
#         server_default=func.now(),
#         nullable=False
#     )


from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    func,
)

from app.db.base import Base


class User(Base):
    __tablename__ = "continuity_users"

    __table_args__ = (
        CheckConstraint(
            "role IN ('hospital_admin', 'patient')",
            name="check_user_role",
        ),
        CheckConstraint(
            """
            (
                role = 'hospital_admin'
                AND hospital_id IS NOT NULL
                AND patient_id IS NULL
            )
            OR
            (
                role = 'patient'
                AND patient_id IS NOT NULL
                AND hospital_id IS NULL
            )
            """,
            name="check_user_role_association",
        ),
        UniqueConstraint(
            "patient_id",
            name="uq_user_patient",
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    full_name = Column(
        String(255),
        nullable=False,
    )

    email = Column(
        String(255),
        nullable=False,
        unique=True,
        index=True,
    )

    password_hash = Column(
        String(255),
        nullable=False,
    )

    role = Column(
        String(30),
        nullable=False,
    )

    hospital_id = Column(
        Integer,
        ForeignKey("hospitals.id"),
        nullable=True,
        index=True,
    )

    patient_id = Column(
        Integer,
        ForeignKey("patients.id"),
        nullable=True,
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    is_email_verified = Column(
        Boolean,
        default=False,
        nullable=False,
    )
