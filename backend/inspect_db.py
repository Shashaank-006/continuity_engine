
from sqlalchemy import inspect, text
from app.db.session import engine

inspector = inspect(engine)

tables = ["patients", "documents", "users", "hospitals"]

print("\n========== DATABASE INSPECTION ==========\n")

existing_tables = inspector.get_table_names()

for table in tables:
    print(f"\nTABLE: {table}")

    if table not in existing_tables:
        print("STATUS: TABLE DOES NOT EXIST")
        continue

    print("STATUS: EXISTS")

    columns = inspector.get_columns(table)

    print("COLUMNS:")
    for column in columns:
        print(
            f"  - {column['name']} "
            f"| Type: {column['type']} "
            f"| Nullable: {column['nullable']}"
        )

    with engine.connect() as connection:
        count = connection.execute(
            text(f'SELECT COUNT(*) FROM "{table}"')
        ).scalar_one()

    print(f"RECORD COUNT: {count}")

print("\n========== INSPECTION COMPLETE ==========")
