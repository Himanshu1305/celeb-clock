package com.bornclock.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.print.PdfFile;
import android.print.PrintAttributes;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLConnection;

/** Turns a self-contained HTML page into an A4 PDF and saves it in the phone's Downloads folder. */
@CapacitorPlugin(name = "SavePdf")
public class SavePdfPlugin extends Plugin {

    private static final long GIVE_UP_MS = 60_000;

    @PluginMethod
    public void save(PluginCall call) {
        final String html = call.getString("html", "");
        final String name = call.getString("name", "BornClock") + ".pdf";
        getActivity().runOnUiThread(() -> new Job(call, html, name).start());
    }

    private final class Job {

        final PluginCall call;
        final String html, name;
        final Handler main = new Handler(Looper.getMainLooper());
        WebView page;
        boolean loaded = false, over = false;

        Job(PluginCall call, String html, String name) {
            this.call = call;
            this.html = html;
            this.name = name;
        }

        void start() {
            page = new WebView(getActivity());
            page.setWebViewClient(
                new WebViewClient() {
                    /** Fonts and pictures come from the files inside the app, not over the network. */
                    @Override
                    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                        Uri u = r.getUrl();
                        String p = u.getPath();
                        if (!"bornclock.com".equals(u.getHost()) || p == null || p.contains("..") || p.endsWith("/")) return null;
                        try {
                            InputStream in = getContext().getAssets().open("public" + p);
                            String type = p.endsWith(".woff2") ? "font/woff2" : URLConnection.guessContentTypeFromName(p);
                            return new WebResourceResponse(type, null, in);
                        } catch (Exception e) {
                            return null;
                        }
                    }

                    @Override
                    public void onPageFinished(WebView v, String url) {
                        if (loaded || over) return;
                        loaded = true;
                        main.postDelayed(Job.this::write, 300); // let fonts settle
                    }
                }
            );
            // A4 at 96 dpi, off screen: gives the page a real size to lay out in.
            page.measure(View.MeasureSpec.makeMeasureSpec(794, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(1123, View.MeasureSpec.EXACTLY));
            page.layout(0, 0, 794, 1123);
            page.loadDataWithBaseURL("https://bornclock.com/", html, "text/html", "UTF-8", null);
            main.postDelayed(() -> end("Took too long", null), GIVE_UP_MS);
        }

        void write() {
            if (over) return;
            final File out = new File(getContext().getCacheDir(), name);
            PrintAttributes a = new PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                .setResolution(new PrintAttributes.Resolution("pdf", "pdf", 300, 300))
                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                .build();
            try {
                PdfFile.write(page.createPrintDocumentAdapter(name), a, out, error -> {
                    if (error != null || out.length() == 0) main.post(() -> end(error != null ? error : "Empty file", null));
                    else new Thread(() -> {
                        try {
                            JSObject r = keep(out);
                            main.post(() -> end(null, r));
                        } catch (Exception e) {
                            main.post(() -> end(String.valueOf(e.getMessage()), null));
                        }
                    }).start();
                });
            } catch (Throwable t) {
                end(String.valueOf(t.getMessage()), null);
            }
        }

        void end(String error, JSObject result) {
            if (over) return;
            over = true;
            main.removeCallbacksAndMessages(null);
            page.stopLoading();
            page.destroy();
            if (error != null) call.reject(error);
            else call.resolve(result);
        }
    }

    /** Android 10+: into Downloads, no permission needed. Older phones: kept in the app, to open or share. */
    private JSObject keep(File f) throws Exception {
        JSObject r = new JSObject();
        r.put("bytes", f.length());
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            r.put("uri", FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f).toString());
            r.put("downloads", false);
            return r;
        }
        ContentResolver cr = getContext().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, f.getName());
        v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new Exception("Downloads is not available");
        try (InputStream in = new FileInputStream(f); OutputStream out = cr.openOutputStream(uri)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0;) out.write(b, 0, n);
        } catch (Exception e) {
            cr.delete(uri, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(uri, v, null, null);
        f.delete();
        r.put("uri", uri.toString());
        r.put("downloads", true);
        return r;
    }

    @PluginMethod
    public void open(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(call.getString("uri", "")), "application/pdf");
        launch(call, i);
    }

    @PluginMethod
    public void share(PluginCall call) {
        Uri uri = Uri.parse(call.getString("uri", ""));
        Intent i = new Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, uri);
        i.setClipData(android.content.ClipData.newRawUri("", uri));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        launch(call, Intent.createChooser(i, null));
    }

    private void launch(PluginCall call, Intent i) {
        try {
            getActivity().startActivity(i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            call.resolve();
        } catch (Exception e) {
            call.reject("No app can open this");
        }
    }
}
