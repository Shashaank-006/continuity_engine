
# from sqlalchemy import Column, Integer, String, Boolean, DateTime, func

# from app.db.base import Base


# class Hospital(Base):

#     __tablename__ = "hospitals"

#     id = Column(
#         Integer,
#         primary_key=True,
#         index=True
#     )

#     name = Column(
#         String(255),
#         nullable=False
#     )

#     email = Column(
#         String(255),
#         nullable=False,
#         unique=True,
#         index=True
#     )

#     address = Column(
#         String(500),
#         nullable=True
#     )

#     phone = Column(
#         String(20),
#         nullable=True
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


from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from sqlalchemy.orm import relationship

from app.db.base import Base


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    name = Column(
        String(255),
        nullable=False,
    )

    email = Column(
        String(255),
        nullable=False,
        unique=True,
        index=True,
    )

    address = Column(
        String(500),
        nullable=True,
    )

    phone = Column(
        String(20),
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

    patients = relationship(
        "Patient",
        secondary="hospital_patients",
        back_populates="hospitals",
    )

    verification_status = Column(
    String(30),
    default="pending_verification",
    nullable=False,
    )
