package com.bornclock.app;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Opens Android's print screen (which includes "Save as PDF") for a self-contained HTML page. */
@CapacitorPlugin(name = "PrintHtml")
public class PrintHtmlPlugin extends Plugin {

    private WebView page; // kept until the next print: the print job reads from it

    @PluginMethod
    public void print(PluginCall call) {
        String html = call.getString("html", "");
        String name = call.getString("name", "BornClock");
        getActivity().runOnUiThread(() -> {
            WebView w = new WebView(getActivity());
            w.setWebViewClient(
                new WebViewClient() {
                    private boolean done = false;

                    @Override
                    public void onPageFinished(WebView view, String url) {
                        if (done) return;
                        done = true;
                        PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                        if (pm == null) {
                            call.reject("Printing is not available");
                            return;
                        }
                        PrintAttributes a = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                        pm.print(name, view.createPrintDocumentAdapter(name), a);
                        call.resolve();
                    }
                }
            );
            page = w;
            w.loadDataWithBaseURL("https://bornclock.com/", html, "text/html", "UTF-8", null);
        });
    }
}
