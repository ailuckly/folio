package io.github.ailuckly.folio;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.DragAndDropPermissions;
import android.view.DragEvent;
import android.view.View;
import android.view.Window;
import androidx.activity.result.ActivityResult;
import androidx.core.content.IntentCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** What the page can't do by itself on a phone (its other half is phone.js). */
@CapacitorPlugin(name = "Folio", permissions = @Permission(alias = "home", strings = { "android.permission.ACCESS_LOCAL_NETWORK" }))
public class FolioPlugin extends Plugin {

    private static final int DEEP = 12; // folders in folders

    /** Books another app handed over, until the page fetches them. */
    private final List<Uri> waiting = new ArrayList<>();

    /** Files being written: a name for the page → where to. */
    private static class Saving {

        Uri uri;
        OutputStream out;
    }

    private final Map<String, Saving> saving = new ConcurrentHashMap<>();

    /** How far the bars of the system and the camera reach into the page: top, right, bottom, left, in its own pixels. */
    private JSObject room = new JSObject();

    @Override
    public void load() {
        File[] left = reached("").listFiles();
        if (left != null) for (File f : left) f.delete();
        // The page is drawn under the bars, and keeps its buttons clear of them itself (--t and so on in app.css). Only the
        // keyboard takes room away from it. (Capacitor's own ways leave strips in another colour, or need a newer WebView.)
        View around = (View) getBridge().getWebView().getParent();
        ViewCompat.setOnApplyWindowInsetsListener(around, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            boolean typing = insets.isVisible(WindowInsetsCompat.Type.ime());
            view.setPadding(0, 0, 0, typing ? insets.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0);
            float px = getContext().getResources().getDisplayMetrics().density;
            room = new JSObject()
                .put("t", Math.ceil(bars.top / px))
                .put("r", Math.ceil(bars.right / px))
                .put("b", typing ? 0 : Math.ceil(bars.bottom / px))
                .put("l", Math.ceil(bars.left / px));
            notifyListeners("room", room);
            return WindowInsetsCompat.CONSUMED;
        });
        around.requestApplyInsets();
        getBridge().getWebView().setOnDragListener((view, event) -> dragged(event));
    }

    @PluginMethod
    public void room(PluginCall call) {
        call.resolve(room);
    }

    // ------------------------------------------------------------------ books from other apps

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String action = intent.getAction();
        List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_VIEW.equals(action)) uris.add(intent.getData());
        else if (Intent.ACTION_SEND.equals(action)) uris.add(IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class));
        else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            List<Uri> all = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (all != null) uris.addAll(all);
        }
        // (once: turned round, or come back to, the activity has the same intent again)
        intent.setAction(Intent.ACTION_MAIN);
        synchronized (waiting) {
            // (only what another app lends: file:// could name this app's own files)
            for (Uri uri : uris) if (uri != null && ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) waiting.add(uri);
            if (waiting.isEmpty()) return;
        }
        notifyListeners("handed", new JSObject());
    }

    @PluginMethod
    public void handed(PluginCall call) {
        List<Uri> uris;
        synchronized (waiting) {
            uris = new ArrayList<>(waiting);
            waiting.clear();
        }
        call.resolve(named(uris));
    }

    // ------------------------------------------------------------------ books dragged in from an app beside this one

    /** What is being dragged is files, as far as one can tell before it is dropped. */
    private boolean files = false;

    /** What was dropped last may be read as long as this is kept. */
    private DragAndDropPermissions lent;

    private boolean dragged(DragEvent event) {
        switch (event.getAction()) {
            case DragEvent.ACTION_DRAG_STARTED:
                ClipDescription what = event.getClipDescription();
                files = event.getLocalState() == null && what != null && (what.hasMimeType("application/*") || what.hasMimeType("text/markdown"));
                break;
            case DragEvent.ACTION_DRAG_ENTERED:
                if (files) notifyListeners("over", new JSObject().put("on", true));
                break;
            case DragEvent.ACTION_DRAG_EXITED:
            case DragEvent.ACTION_DRAG_ENDED:
                if (files) notifyListeners("over", new JSObject().put("on", false));
                break;
            case DragEvent.ACTION_DROP:
                List<Uri> uris = new ArrayList<>();
                ClipData clip = event.getClipData();
                for (int i = 0; clip != null && i < clip.getItemCount(); i++) {
                    Uri uri = clip.getItemAt(i).getUri();
                    if (uri != null && ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) uris.add(uri);
                }
                if (uris.isEmpty()) break;
                if (lent != null) lent.release();
                lent = getActivity().requestDragAndDropPermissions(event);
                getBridge().execute(() -> notifyListeners("dropped", named(uris)));
                return true;
        }
        // (words dragged into a field are the page's own affair)
        return files || getBridge().getWebView().onDragEvent(event);
    }

    private JSObject named(List<Uri> uris) {
        JSArray all = new JSArray();
        for (Uri uri : uris) all.put(new JSObject().put("uri", uri.toString()).put("name", nameOf(uri)));
        return new JSObject().put("files", all);
    }

    /** Its name; with the ending its kind has, if it has none (some apps leave it out). */
    private String nameOf(Uri uri) {
        ContentResolver from = getContext().getContentResolver();
        String name = null;
        try (Cursor c = from.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (RuntimeException e) {
            // (it won't say)
        }
        if (name == null || name.isEmpty()) name = uri.getLastPathSegment();
        if (name == null) name = "book";
        name = name.substring(name.lastIndexOf('/') + 1);
        if (isBook(name)) return name;
        String type = from.getType(uri);
        if ("application/pdf".equals(type)) return name + ".pdf";
        if ("application/epub+zip".equals(type)) return name + ".epub";
        if ("text/markdown".equals(type)) return name + ".md";
        if ("text/plain".equals(type)) return name + ".txt";
        return name;
    }

    private static boolean isBook(String name) {
        return name.toLowerCase(Locale.ROOT).matches(".*\\.(pdf|epub|txt|md|xml)");
    }

    // ------------------------------------------------------------------ a folder

    @PluginMethod
    public void pickFolder(PluginCall call) {
        startActivityForResult(call, new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), "folderPicked");
    }

    @ActivityCallback
    private void folderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri tree = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (tree == null) {
            call.resolve();
            return;
        }
        getBridge().execute(() -> {
            try {
                String top = DocumentsContract.getTreeDocumentId(tree);
                JSArray files = new JSArray();
                walk(tree, top, titleOf(DocumentsContract.buildDocumentUriUsingTree(tree, top)), DEEP, files);
                call.resolve(new JSObject().put("files", files));
            } catch (RuntimeException e) {
                call.reject(e.getMessage(), e);
            }
        });
    }

    private String titleOf(Uri folder) {
        try (Cursor c = getContext().getContentResolver().query(folder, new String[] { Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        }
        return "Folio";
    }

    private void walk(Uri tree, String folder, String path, int deep, JSArray files) {
        String[] what = { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE };
        List<String[]> folders = new ArrayList<>();
        Uri in = DocumentsContract.buildChildDocumentsUriUsingTree(tree, folder);
        try (Cursor c = getContext().getContentResolver().query(in, what, null, null, null)) {
            while (c != null && c.moveToNext()) {
                String name = c.getString(1);
                if (name == null || name.startsWith(".")) continue;
                if (Document.MIME_TYPE_DIR.equals(c.getString(2))) folders.add(new String[] { c.getString(0), path + "/" + name });
                else if (isBook(name)) {
                    Uri uri = DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0));
                    files.put(new JSObject().put("uri", uri.toString()).put("name", name).put("path", path + "/" + name));
                }
            }
        }
        if (deep > 0) for (String[] f : folders) walk(tree, f[0], f[1], deep - 1, files);
    }

    // ------------------------------------------------------------------ files that are saved

    @PluginMethod
    public void saveAs(PluginCall call) {
        Intent ask = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "Folio"));
        startActivityForResult(call, ask, "placeChosen");
    }

    @ActivityCallback
    private void placeChosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri == null) {
            call.resolve();
            return;
        }
        try {
            Saving s = new Saving();
            s.uri = uri;
            s.out = getContext().getContentResolver().openOutputStream(uri, "wt");
            if (s.out == null) throw new IOException("The file could not be made");
            String id = UUID.randomUUID().toString();
            saving.put(id, s);
            call.resolve(new JSObject().put("id", id));
        } catch (IOException | RuntimeException e) {
            call.reject(e.getMessage(), e);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Saving s = saving.get(call.getString("id", ""));
        String data = call.getString("data");
        if (s == null || data == null) {
            call.reject("No such file");
            return;
        }
        try {
            s.out.write(Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject(e.getMessage(), e);
        }
    }

    @PluginMethod
    public void finish(PluginCall call) {
        Saving s = saving.remove(call.getString("id", ""));
        if (s == null) {
            call.reject("No such file");
            return;
        }
        try {
            s.out.close();
            // (half a file is worse than none)
            if (Boolean.TRUE.equals(call.getBoolean("failed", false))) DocumentsContract.deleteDocument(getContext().getContentResolver(), s.uri);
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject(e.getMessage(), e);
        }
    }

    // ------------------------------------------------------------------ libraries of your own

    private final ExecutorService reaching = Executors.newCachedThreadPool();

    /** Those that are being fetched. */
    private final Set<String> wanted = ConcurrentHashMap.newKeySet();

    private File reached(String id) {
        File dir = new File(getContext().getCacheDir(), "reached");
        dir.mkdirs();
        return id.isEmpty() ? dir : new File(dir, id.replaceAll("[^\\w-]", ""));
    }

    /** From Android 17 on, what is in the network at home has to be allowed. */
    private boolean barred(String url) {
        return Build.VERSION.SDK_INT >= 37 && getPermissionState("home") != PermissionState.GRANTED && Reach.atHome(url);
    }

    /** May it go there? Asks you, if it has to. */
    @PluginMethod
    public void allow(PluginCall call) {
        reaching.execute(() -> {
            if (barred(call.getString("url", ""))) getActivity().runOnUiThread(() -> requestPermissionForAlias("home", call, "allowed"));
            else call.resolve(new JSObject().put("ok", true));
        });
    }

    @PermissionCallback
    private void allowed(PluginCall call) {
        call.resolve(new JSObject().put("ok", getPermissionState("home") == PermissionState.GRANTED));
    }

    /** What is at an address → a file the page can fetch, until it says it has it. */
    @PluginMethod
    public void reach(PluginCall call) {
        wanted.add(call.getString("id", ""));
        reaching.execute(() -> {
            if (barred(call.getString("url", ""))) call.resolve(new JSObject().put("lost", "home"));
            else fetch(call);
        });
    }

    private void fetch(PluginCall call) {
        String id = call.getString("id", "");
        File into = reached(id);
        try {
            Reach.Answer a = Reach.get(call.getString("url", ""), call.getString("auth"), into, () -> !wanted.contains(id), (have, of) ->
                notifyListeners("reached", new JSObject().put("id", id).put("have", have).put("of", of))
            );
            call.resolve(new JSObject().put("status", a.status).put("type", a.type).put("at", a.at).put("file", into.getAbsolutePath()));
        } catch (IOException | RuntimeException e) {
            into.delete();
            call.resolve(new JSObject().put("lost", "1"));
        }
    }

    /** The page has it, or wants it no longer. */
    @PluginMethod
    public void leave(PluginCall call) {
        String id = call.getString("id", "");
        wanted.remove(id);
        if (!id.isEmpty()) reached(id).delete();
        call.resolve();
    }

    // ------------------------------------------------------------------ the rest

    /** The whole screen: the bars of the system go, and come for a moment with a swipe from the edge. */
    @PluginMethod
    public void setFull(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity()
            .runOnUiThread(() -> {
                Window window = getActivity().getWindow();
                WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
                bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (on) bars.hide(WindowInsetsCompat.Type.systemBars());
                else bars.show(WindowInsetsCompat.Type.systemBars());
                call.resolve();
            });
    }

    @PluginMethod
    public void about(PluginCall call) {
        try {
            String version = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionName;
            call.resolve(new JSObject().put("version", version));
        } catch (PackageManager.NameNotFoundException e) {
            call.reject(e.getMessage(), e);
        }
    }
}
