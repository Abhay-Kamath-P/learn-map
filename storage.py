"""Database connections for local SQLite and hosted PostgreSQL."""

import sqlite3


class PostgresConnection:
    def __init__(self, url):
        from psycopg import connect
        from psycopg.rows import dict_row

        self.connection = connect(url, row_factory=dict_row, connect_timeout=10, prepare_threshold=None)

    def execute(self, sql, parameters=()):
        return self.connection.execute(sql.replace("?", "%s"), parameters)

    def executemany(self, sql, parameters):
        with self.connection.cursor() as cursor:
            cursor.executemany(sql.replace("?", "%s"), parameters)

    def begin_write(self):
        # Match SQLite's writer serialization across separate function instances.
        self.connection.execute("SELECT pg_advisory_xact_lock(74103624)")

    def commit(self):
        self.connection.commit()

    def close(self):
        self.connection.close()


def connect_database(path, url):
    if url:
        return PostgresConnection(url)
    connection = sqlite3.connect(path, timeout=15)
    connection.row_factory = sqlite3.Row
    return connection


def begin_write(connection):
    if isinstance(connection, PostgresConnection):
        connection.begin_write()
    else:
        connection.execute("BEGIN IMMEDIATE")
