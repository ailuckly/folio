package io.github.ailuckly.folio;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URL;
import java.util.function.BooleanSupplier;

/**
 * Fetches what is at an address of one of your own libraries (js/ownlib.js), whatever its site allows a web page. (Nothing of
 * Android's in here: ReachTest tries it on a computer.)
 */
final class Reach {

    interface Step {
        void at(long have, long of);
    }

    static final class Answer {

        int status;
        String type = "";
        String at = "";
    }

    static final class Stopped extends IOException {}

    private static final int HOPS = 6;

    private Reach() {}

    /** auth goes to the site that was asked, and to no other it may send us on to. */
    static Answer get(String address, String auth, File into, BooleanSupplier stopped, Step step) throws IOException {
        URL first = new URL(address);
        URL url = first;
        for (int hop = 0; ; hop++) {
            if (!url.getProtocol().matches("https?")) throw new IOException("Not on the web: " + url.getProtocol());
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            try {
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setUseCaches(false);
                if (auth != null && !auth.isEmpty() && same(first, url)) c.setRequestProperty("Authorization", auth);
                int status = c.getResponseCode();
                String on = status >= 301 && status <= 308 && status != 304 ? c.getHeaderField("Location") : null;
                if (on != null) {
                    if (hop == HOPS) throw new IOException("Sent on too often");
                    url = new URL(url, on);
                    continue;
                }
                Answer a = new Answer();
                a.status = status;
                a.at = url.toString();
                if (c.getContentType() != null) a.type = c.getContentType();
                try (InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream(); OutputStream out = new FileOutputStream(into)) {
                    if (in != null) copy(in, out, c.getContentLengthLong(), stopped, step);
                }
                return a;
            } finally {
                c.disconnect();
            }
        }
    }

    private static void copy(InputStream in, OutputStream out, long of, BooleanSupplier stopped, Step step) throws IOException {
        byte[] piece = new byte[64 * 1024];
        long have = 0;
        long told = 0;
        for (int n; (n = in.read(piece)) >= 0; ) {
            if (stopped.getAsBoolean()) throw new Stopped();
            out.write(piece, 0, n);
            have += n;
            long now = System.currentTimeMillis();
            if (now - told < 100) continue;
            told = now;
            step.at(have, of);
        }
        if (of > 0 && have < of) throw new IOException("It broke off");
    }

    private static boolean same(URL a, URL b) {
        return a.getProtocol().equals(b.getProtocol()) && a.getHost().equalsIgnoreCase(b.getHost()) && port(a) == port(b);
    }

    private static int port(URL u) {
        return u.getPort() < 0 ? u.getDefaultPort() : u.getPort();
    }

    /** Is it in the network at home? (From Android 17 an app has to ask before it may go there.) */
    static boolean atHome(String address) {
        try {
            for (InetAddress a : InetAddress.getAllByName(new URL(address).getHost())) {
                boolean own = a instanceof Inet6Address && (a.getAddress()[0] & 0xfe) == 0xfc;
                if (own || a.isSiteLocalAddress() || a.isLinkLocalAddress()) return true;
            }
        } catch (IOException | RuntimeException e) {
            // (nobody knows the name: that comes out when it is asked)
        }
        return false;
    }
}
