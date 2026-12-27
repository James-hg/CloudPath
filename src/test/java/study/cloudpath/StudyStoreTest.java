package study.cloudpath;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class StudyStoreTest {
    private final ObjectMapper mapper = new ObjectMapper();

    private StudyStore.Snapshot write(StudyStore store, String note) throws Exception {
        var edit = store.read();
        edit.data().put("notes", note);
        return store.save(edit).orElseThrow();
    }

    @Test
    void persistsNotesAndRejectsStaleWrites(@TempDir Path folder) throws Exception {
        var first = new StudyStore(folder, mapper);
        var stale = first.read();
        var saved = write(first, "S3 • private");
        first.close();

        var reopened = new StudyStore(folder, mapper);
        assertTrue(reopened.save(stale).isEmpty());
        assertEquals(saved, reopened.read());
        reopened.close();
    }

    @Test
    void keepsOneCopyFromTheStartOfTheDay(@TempDir Path folder) throws Exception {
        var store = new StudyStore(folder, mapper);
        assertTrue(store.backups().isEmpty());
        write(store, "one");
        assertTrue(store.backups().isEmpty(), "an empty workspace is not worth keeping");
        write(store, "two");
        write(store, "three");
        var backups = store.backups();
        assertEquals(1, backups.size());
        var data = store.backupData(backups.get(0).taken()).orElseThrow();
        assertEquals("one", data.get("notes").asText());
        assertTrue(store.backupData("1999-01-01").isEmpty());
        store.close();
    }

    @Test
    void addsACopyOnRequestAndRemovesTheOldest(@TempDir Path folder) throws Exception {
        var store = new StudyStore(folder, mapper);
        write(store, "one");
        try (var other = DriverManager.getConnection("jdbc:sqlite:" + folder.resolve("study.db"));
             var sql = other.createStatement()) {
            for (int day = 10; day < 10 + StudyStore.KEEP; day++)
                sql.execute("INSERT INTO backups VALUES ('2020-01-" + day + "', 1, '{}')");
        }
        store.backupNow();
        var backups = store.backups();
        assertEquals(StudyStore.KEEP, backups.size());
        assertTrue(backups.get(0).taken().contains(":"));
        assertEquals("2020-01-11", backups.get(backups.size() - 1).taken());
        store.close();
    }

    @Test
    void opensAWorkspaceMadeByTheFirstVersion(@TempDir Path folder) throws Exception {
        try (var old = DriverManager.getConnection("jdbc:sqlite:" + folder.resolve("study.db"));
             var sql = old.createStatement()) {
            sql.execute("CREATE TABLE workspace (id INTEGER PRIMARY KEY, revision INTEGER, data TEXT)");
            sql.execute("INSERT INTO workspace VALUES (1, 7, '{\"schema\":1,\"goal\":9}')");
        }
        var store = new StudyStore(folder, mapper);
        assertEquals(7, store.read().revision());
        assertEquals(9, store.read().data().get("goal").asInt());
        store.close();
    }

    @Test
    void exportsNeverEscapeTheFolderOrReplaceFiles(@TempDir Path folder) throws Exception {
        assertEquals("Who secures what", StudyApi.fileName("Who secures what?"));
        assertEquals("etcpasswd", StudyApi.fileName("../../etc/passwd"));
        assertEquals("Notes", StudyApi.fileName("../"));
        assertEquals(80, StudyApi.fileName("a".repeat(500)).length());
        var first = StudyApi.write(folder, "Café", "md", "1");
        var second = StudyApi.write(folder, "Café", "md", "2");
        assertEquals("CloudPath - Café.md", first.getFileName().toString());
        assertEquals("CloudPath - Café 2.md", second.getFileName().toString());
        assertEquals("1", Files.readString(first));
    }
}
