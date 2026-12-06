"""add patient preferred language

Revision ID: 84b36ebe34d1
Revises: ea49ad91a1a1
Create Date: 2026-12-05 20:22:11.395858

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '84b36ebe34d1'
down_revision: Union[str, Sequence[str], None] = 'ea49ad91a1a1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'patients',
        sa.Column(
            'preferred_language',
            sa.String(length=50),
            server_default='English',
            nullable=False,
        ),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('patients', 'preferred_language')
