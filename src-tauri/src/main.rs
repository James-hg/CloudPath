use std::{
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    process::Command,
    thread,
    time::Duration,
};
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

const HOME: &str = "http://127.0.0.1:17843/";

fn ready() -> bool {
    let address = SocketAddr::from(([127, 0, 0, 1], 17843));
    let Ok(mut socket) = TcpStream::connect_timeout(&address, Duration::from_millis(300)) else {
        return false;
    };
    let _ = socket.set_read_timeout(Some(Duration::from_secs(1)));
    let _ = socket.write_all(
        b"GET /api/health HTTP/1.0\r\nHost: 127.0.0.1:17843\r\nConnection: close\r\n\r\n",
    );
    let mut response = String::new();
    socket.read_to_string(&mut response).is_ok() && response.contains("cloudpath-v1")
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // Reuse a running browser service, or start our bundled copy.
            if !ready() {
                let folder = app.path().resource_dir()?.join("service");
                let mut service = Command::new(folder.join("runtime/bin/java"))
                    .arg(format!("-Dcloudpath.parent={}", std::process::id()))
                    .arg("-jar")
                    .arg(folder.join("cloudpath.jar"))
                    .spawn()?;
                for _ in 0..200 {
                    if ready() {
                        break;
                    }
                    if service.try_wait()?.is_some() {
                        break;
                    }
                    thread::sleep(Duration::from_millis(150));
                }
                if !ready() {
                    let _ = service.kill();
                    return Err("CloudPath could not start on port 17843".into());
                }
            }
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(HOME.parse()?))
                .title("CloudPath")
                .inner_size(1340., 870.)
                .min_inner_size(860., 620.)
                // Tells the page that this window opens links in the browser.
                .initialization_script("window.cloudpathDesktop = true")
                .on_navigation(|url| {
                    if url.as_str().starts_with(HOME) {
                        return true;
                    }
                    if url.scheme() == "https" {
                        let _ = Command::new("/usr/bin/open").arg(url.as_str()).spawn();
                    }
                    false
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("CloudPath startup failed");
}
