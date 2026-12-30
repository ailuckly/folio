package io.github.ailuckly.folio;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FolioPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher()
            .addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        if (bridge == null) {
                            finish();
                            return;
                        }
                        // (the page knows what there is to close; with nothing left, the app stays ready in the background)
                        bridge
                            .getWebView()
                            .evaluateJavascript("!!(window.folioBack && folioBack())", (went) -> {
                                if (!"true".equals(went)) moveTaskToBack(true);
                            });
                    }
                }
            );
    }
}
