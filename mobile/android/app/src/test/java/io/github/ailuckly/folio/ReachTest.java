package io.github.ailuckly.folio;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.BufferedReader;
import java.io.File;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;
import org.junit.Test;

public class ReachTest {

    /** A site that answers with what `say` makes of the lines it was asked with. */
    private static final class Site implements AutoCloseable {

        final ServerSocket socket = new ServerSocket(0, 20, InetAddress.getByName("127.0.0.1"));
        final List<String> asked = new CopyOnWriteArrayList<>();

        Site(Function<String, String> say) throws IOException {
            Thread t = new Thread(() -> {
                while (!socket.isClosed()) {
                    try (Socket s = socket.accept()) {
                        BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
                        StringBuilder all = new StringBuilder();
                        for (String l; (l = in.readLine()) != null && !l.isEmpty(); ) all.append(l).append('\n');
                        asked.add(all.toString());
                        s.getOutputStream().write(say.apply(all.toString()).getBytes(StandardCharsets.UTF_8));
                    } catch (IOException e) {
                        // (closed)
                    }
                }
            });
            t.setDaemon(true);
            t.start();
        }

        String url(String path) {
            return "http://127.0.0.1:" + socket.getLocalPort() + path;
        }

        @Override
        public void close() throws IOException {
            socket.close();
        }
    }

    private static String answer(String status, String more, String body) {
        return "HTTP/1.1 " + status + "\r\nConnection: close\r\nContent-Length: " + body.getBytes(StandardCharsets.UTF_8).length + "\r\n" + more + "\r\n" + body;
    }

    private static Reach.Answer get(String url, String auth, File into) throws IOException {
        return Reach.get(url, auth, into, () -> false, (have, of) -> {});
    }

    private static String in(File f) throws IOException {
        return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
    }

    @Test
    public void bringsWhatIsThere() throws IOException {
        File f = File.createTempFile("reach", null);
        try (Site s = new Site(q -> q.contains("Authorization: Basic abc") ? answer("200 OK", "Content-Type: application/atom+xml\r\n", "书") : answer("401 No", "", "who?"))) {
            Reach.Answer a = get(s.url("/opds"), "Basic abc", f);
            assertEquals(200, a.status);
            assertEquals("application/atom+xml", a.type);
            assertEquals(s.url("/opds"), a.at);
            assertEquals("书", in(f));
            assertEquals(401, get(s.url("/opds"), null, f).status);
        }
    }

    @Test
    public void tellsNoOtherSiteThePassword() throws IOException {
        File f = File.createTempFile("reach", null);
        try (Site other = new Site(q -> answer("200 OK", "", "there")); Site s = new Site(q -> q.startsWith("GET /a ") ? answer("302 Found", "Location: /b\r\n", "") : answer("302 Found", "Location: " + other.url("/c") + "\r\n", ""))) {
            Reach.Answer a = get(s.url("/a"), "Basic abc", f);
            assertEquals(other.url("/c"), a.at);
            assertEquals("there", in(f));
            assertEquals(2, s.asked.size());
            for (String q : s.asked) assertTrue(q.contains("Authorization: Basic abc"));
            assertFalse(other.asked.get(0).contains("Authorization"));
        }
    }

    @Test
    public void givesUp() throws IOException {
        File f = File.createTempFile("reach", null);
        try (Site s = new Site(q -> q.startsWith("GET /round") ? answer("302 Found", "Location: /round\r\n", "") : "HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 500\r\n\r\nhalf")) {
            for (String path : new String[] { "/round", "/half" }) {
                try {
                    get(s.url(path), null, f);
                    fail(path);
                } catch (IOException e) {
                    // (as it should be)
                }
            }
            try {
                Reach.get(s.url("/half"), null, f, () -> true, (have, of) -> {});
                fail("stopped");
            } catch (Reach.Stopped e) {
                // (as it should be)
            }
        }
        try {
            get("file:///etc/hosts", null, f);
            fail("a file");
        } catch (IOException e) {
            // (as it should be)
        }
    }

    @Test
    public void knowsWhatIsAtHome() {
        for (String s : new String[] { "192.168.1.5:8080", "10.0.0.2", "172.20.1.1", "[fd00::5]", "169.254.3.4" }) assertTrue(s, Reach.atHome("http://" + s + "/opds"));
        for (String s : new String[] { "93.184.215.14", "[2606:2800::1]", "127.0.0.1" }) assertFalse(s, Reach.atHome("http://" + s + "/opds"));
    }
}
