"""add_benchmark_tables

Revision ID: 7b89d44a2c1f
Revises: 5526dc14a31b
Create Date: 2026-11-28 17:58:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '7b89d44a2c1f'
down_revision = '5526dc14a31b'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'benchmarks',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('project_id', sa.String(length=36), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('project_version', sa.String(length=100), nullable=True),
        sa.Column('test_scenario_ids', sa.JSON(), nullable=False),
        sa.Column('participant_id', sa.String(length=100), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_benchmarks_project_id'), 'benchmarks', ['project_id'], unique=False)

    op.create_table(
        'benchmark_runs',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('benchmark_id', sa.String(length=36), nullable=False),
        sa.Column('run_number', sa.Integer(), nullable=False),
        sa.Column('repeat_identifier', sa.String(length=100), nullable=False),
        sa.Column('manual_mode', sa.String(length=50), nullable=True),
        sa.Column('manual_stage_timings', sa.JSON(), nullable=False),
        sa.Column('manual_total_seconds', sa.Float(), nullable=False),
        sa.Column('manual_notes', sa.Text(), nullable=True),
        sa.Column('manual_errors_identified', sa.Integer(), nullable=True),
        sa.Column('manual_errors_missed', sa.Integer(), nullable=True),
        sa.Column('manual_root_cause_result', sa.String(length=255), nullable=True),
        sa.Column('manual_verification_result', sa.String(length=255), nullable=True),
        sa.Column('syncsentry_stage_timings', sa.JSON(), nullable=False),
        sa.Column('syncsentry_total_seconds', sa.Float(), nullable=False),
        sa.Column('syncsentry_manual_action_seconds', sa.Float(), nullable=True),
        sa.Column('syncsentry_findings_count', sa.Integer(), nullable=True),
        sa.Column('syncsentry_verified_failures', sa.Integer(), nullable=True),
        sa.Column('syncsentry_false_positives', sa.Integer(), nullable=True),
        sa.Column('syncsentry_missed_failures', sa.Integer(), nullable=True),
        sa.Column('syncsentry_reproductions_count', sa.Integer(), nullable=True),
        sa.Column('syncsentry_replay_success_count', sa.Integer(), nullable=True),
        sa.Column('test_results', sa.JSON(), nullable=False),
        sa.Column('time_saved_seconds', sa.Float(), nullable=True),
        sa.Column('time_saved_percentage', sa.Float(), nullable=True),
        sa.Column('precision', sa.Float(), nullable=True),
        sa.Column('recall', sa.Float(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['benchmark_id'], ['benchmarks.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_benchmark_runs_benchmark_id'), 'benchmark_runs', ['benchmark_id'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_benchmark_runs_benchmark_id'), table_name='benchmark_runs')
    op.drop_table('benchmark_runs')
    op.drop_index(op.f('ix_benchmarks_project_id'), table_name='benchmarks')
    op.drop_table('benchmarks')
