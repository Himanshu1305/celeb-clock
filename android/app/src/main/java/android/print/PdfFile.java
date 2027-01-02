package android.print;

import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import java.io.File;

/**
 * Writes what a print adapter would print straight into a PDF file, with no print screen.
 * It sits in this package because the two callback constructors are not public.
 */
public final class PdfFile {

    public interface Done {
        void finished(String error);
    }

    private PdfFile() {}

    public static void write(PrintDocumentAdapter adapter, PrintAttributes attributes, File out, Done done) {
        adapter.onStart();
        adapter.onLayout(
            null,
            attributes,
            new CancellationSignal(),
            new PrintDocumentAdapter.LayoutResultCallback() {
                @Override
                public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {
                    final ParcelFileDescriptor fd;
                    try {
                        fd = ParcelFileDescriptor.open(
                            out,
                            ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE | ParcelFileDescriptor.MODE_READ_WRITE
                        );
                    } catch (Exception e) {
                        done.finished(String.valueOf(e.getMessage()));
                        return;
                    }
                    adapter.onWrite(
                        new PageRange[] { PageRange.ALL_PAGES },
                        fd,
                        new CancellationSignal(),
                        new PrintDocumentAdapter.WriteResultCallback() {
                            @Override
                            public void onWriteFinished(PageRange[] pages) {
                                end(pages != null && pages.length > 0 ? null : "No pages");
                            }

                            @Override
                            public void onWriteFailed(CharSequence error) {
                                end("Write failed: " + error);
                            }

                            private void end(String error) {
                                try {
                                    fd.close();
                                } catch (Exception ignored) {}
                                adapter.onFinish();
                                done.finished(error);
                            }
                        }
                    );
                }

                @Override
                public void onLayoutFailed(CharSequence error) {
                    done.finished("Layout failed: " + error);
                }
            },
            new Bundle()
        );
    }
}
