package study.cloudpath;

import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class StudyApi {
    private final StudyStore store;

    StudyApi(StudyStore store) {
        this.store = store;
    }

    @PostMapping(value="/export", consumes="text/plain;charset=UTF-8", headers="X-CloudPath=1")
    String export(@RequestBody String text, @RequestParam(defaultValue="Notes") String name,
                  @RequestParam(defaultValue="md") String type) throws IOException {
        if (!type.equals("md") && !type.equals("json"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var folder = Path.of(System.getProperty("user.home"), "Downloads");
        Files.createDirectories(folder);
        return write(folder, fileName(name), type, text).toString();
    }

    // Lesson titles contain punctuation. Keep only characters that are safe in a file name.
    static String fileName(String name) {
        var clean = name.replaceAll("[^\\p{L}\\p{N} &-]", "").strip();
        return clean.isEmpty() ? "Notes" : clean.substring(0, Math.min(80, clean.length()));
    }

    // Number repeat exports so previous files stay safe.
    static Path write(Path folder, String name, String type, String text) throws IOException {
        for (int copy = 1; ; copy++) {
            var file = folder.resolve("CloudPath - " + name + (copy > 1 ? " " + copy : "") + "." + type);
            try {
                return Files.writeString(file, text, StandardOpenOption.CREATE_NEW);
            } catch (FileAlreadyExistsException taken) {
                // Try the next number.
            }
        }
    }

    @GetMapping("/health")
    String health() {
        return "cloudpath-v1";
    }

    @GetMapping("/study")
    ResponseEntity<StudyStore.Snapshot> load() throws SQLException, IOException {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(store.read());
    }

    @PutMapping(value="/study", consumes=MediaType.APPLICATION_JSON_VALUE, headers="X-CloudPath=1")
    StudyStore.Snapshot save(@RequestBody StudyStore.Snapshot snapshot) throws SQLException {
        if (snapshot.data() == null || snapshot.data().path("schema").asInt() != 1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return store.save(snapshot).orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT));
    }

    @GetMapping("/backups")
    ResponseEntity<List<StudyStore.Backup>> backups() throws SQLException {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(store.backups());
    }

    @PostMapping(value="/backups", headers="X-CloudPath=1")
    void backup() throws SQLException {
        store.backupNow();
    }

    @GetMapping("/backups/{taken}")
    ObjectNode backup(@PathVariable String taken) throws SQLException, IOException {
        return store.backupData(taken).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
