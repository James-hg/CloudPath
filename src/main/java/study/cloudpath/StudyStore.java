package study.cloudpath;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;

@Repository
class StudyStore {
    record Snapshot(long revision, ObjectNode data) {}
    record Backup(String taken, long revision) {}

    static final int KEEP = 20;
    private final Connection database;
    private final ObjectMapper json;

    StudyStore(@Value("${cloudpath.folder}") Path folder, ObjectMapper json)
            throws IOException, SQLException {
        this.json = json;
        Files.createDirectories(folder);
        database = DriverManager.getConnection("jdbc:sqlite:" + folder.resolve("study.db"));
        try (var sql = database.createStatement()) {
            sql.execute("CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, revision INTEGER, data TEXT)");
            sql.execute("INSERT OR IGNORE INTO workspace VALUES (1, 0, '{}')");
            sql.execute("CREATE TABLE IF NOT EXISTS backups (taken TEXT PRIMARY KEY, revision INTEGER, data TEXT)");
        }
    }

    synchronized Snapshot read() throws SQLException, IOException {
        try (var query = database.createStatement();
             var row = query.executeQuery("SELECT revision, data FROM workspace WHERE id=1")) {
            row.next();
            return new Snapshot(row.getLong(1), json.readValue(row.getString(2), ObjectNode.class));
        }
    }

    synchronized Optional<Snapshot> save(Snapshot next) throws SQLException {
        // The first change each day keeps a copy of how the workspace looked before it.
        backup(LocalDate.now().toString());
        // A stale browser tab must never silently replace newer notes.
        try (var update = database.prepareStatement("""
                UPDATE workspace SET revision=revision+1, data=?
                WHERE id=1 AND revision=?
                """)) {
            update.setString(1, next.data().toString());
            update.setLong(2, next.revision());
            if (update.executeUpdate() == 0) return Optional.empty();
            return Optional.of(new Snapshot(next.revision()+1, next.data()));
        }
    }

    synchronized void backupNow() throws SQLException {
        backup(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
    }

    private void backup(String taken) throws SQLException {
        try (var copy = database.prepareStatement("""
                INSERT OR IGNORE INTO backups
                SELECT ?, revision, data FROM workspace WHERE id=1 AND revision>0
                """)) {
            copy.setString(1, taken);
            if (copy.executeUpdate() == 0) return;
        }
        try (var prune = database.prepareStatement("""
                DELETE FROM backups WHERE taken NOT IN
                (SELECT taken FROM backups ORDER BY taken DESC LIMIT ?)
                """)) {
            prune.setInt(1, KEEP);
            prune.executeUpdate();
        }
    }

    synchronized List<Backup> backups() throws SQLException {
        try (var query = database.createStatement();
             var row = query.executeQuery("SELECT taken, revision FROM backups ORDER BY taken DESC")) {
            var list = new ArrayList<Backup>();
            while (row.next()) list.add(new Backup(row.getString(1), row.getLong(2)));
            return list;
        }
    }

    synchronized Optional<ObjectNode> backupData(String taken) throws SQLException, IOException {
        try (var query = database.prepareStatement("SELECT data FROM backups WHERE taken=?")) {
            query.setString(1, taken);
            try (var row = query.executeQuery()) {
                if (!row.next()) return Optional.empty();
                return Optional.of(json.readValue(row.getString(1), ObjectNode.class));
            }
        }
    }

    @PreDestroy
    void close() throws SQLException {
        database.close();
    }
}
