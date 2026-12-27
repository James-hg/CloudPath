package study.cloudpath;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CloudPath {
    public static void main(String[] args) {
        SpringApplication.run(CloudPath.class, args);

        // Close the service if the desktop window's process disappears.
        Long parent = Long.getLong("cloudpath.parent");
        if (parent != null) {
            ProcessHandle.of(parent).ifPresentOrElse(
                process -> process.onExit().thenRun(() -> System.exit(0)),
                () -> System.exit(0)
            );
        }
    }
}
