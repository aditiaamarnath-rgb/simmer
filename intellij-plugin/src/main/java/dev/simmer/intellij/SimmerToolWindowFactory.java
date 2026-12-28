package dev.simmer.intellij;

import com.intellij.openapi.Disposable;
import com.intellij.openapi.project.DumbAware;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.Disposer;
import com.intellij.openapi.wm.ToolWindow;
import com.intellij.openapi.wm.ToolWindowFactory;
import com.intellij.openapi.wm.ToolWindowManager;
import com.intellij.ui.content.Content;
import com.intellij.ui.jcef.JBCefApp;
import com.intellij.ui.jcef.JBCefBrowser;
import org.cef.browser.CefBrowser;
import org.cef.browser.CefFrame;
import org.cef.handler.CefLoadHandlerAdapter;
import org.cef.handler.CefRequestHandlerAdapter;
import org.cef.network.CefRequest;
import org.jetbrains.annotations.NotNull;

import javax.swing.*;
import java.awt.*;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/** Docked, project-scoped kitchen. Claude remains in the user's normal terminal. */
public final class SimmerToolWindowFactory implements ToolWindowFactory, DumbAware {
    @Override
    public void createToolWindowContent(@NotNull Project project, @NotNull ToolWindow toolWindow) {
        if (!JBCefApp.isSupported()) {
            JPanel fallback = new JPanel(new BorderLayout());
            fallback.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));
            fallback.add(new JLabel("<html>Simmer needs IntelliJ's bundled JetBrains Runtime.<br>"
                    + "Choose the bundled runtime, restart the IDE, and reopen Simmer.</html>"), BorderLayout.NORTH);
            Content content = toolWindow.getContentManager().getFactory().createContent(fallback, "", false);
            toolWindow.getContentManager().addContent(content);
            return;
        }
        KitchenPanel panel = new KitchenPanel(project);
        Content content = toolWindow.getContentManager().getFactory().createContent(panel, "", false);
        content.setDisposer(panel);
        content.setPreferredFocusableComponent(panel.browser.getComponent());
        toolWindow.getContentManager().addContent(content);
        panel.connect();
    }

    private static final class KitchenPanel extends JPanel implements Disposable {
        private static final String BASE = "http://127.0.0.1:43127";
        private final Project project;
        private final String url;
        private final JBCefBrowser browser = new JBCefBrowser();
        private final CardLayout cards = new CardLayout();
        private final JPanel body = new JPanel(cards);
        private final JLabel status = new JLabel("Connecting to the kitchen…");
        private volatile boolean disposed;

        KitchenPanel(Project project) {
            super(new BorderLayout());
            this.project = project;
            String basePath = project.getBasePath();
            url = BASE + "/ide" + (basePath == null ? "" : "?project=" + URLEncoder.encode(basePath, StandardCharsets.UTF_8));

            JButton reconnect = new JButton("Reconnect");
            reconnect.setToolTipText("Reload the kitchen after starting or restarting the Simmer bridge");
            reconnect.addActionListener(event -> connect());
            JPanel toolbar = new JPanel(new BorderLayout(8, 0));
            toolbar.setBorder(BorderFactory.createEmptyBorder(4, 8, 4, 8));
            toolbar.add(new JLabel("Claude Code kitchen"), BorderLayout.WEST);
            toolbar.add(reconnect, BorderLayout.EAST);
            add(toolbar, BorderLayout.NORTH);

            JPanel setup = new JPanel(new BorderLayout(0, 12));
            setup.setBorder(BorderFactory.createEmptyBorder(18, 14, 18, 14));
            setup.add(status, BorderLayout.NORTH);
            JTextArea instructions = new JTextArea("In a terminal in your Simmer folder, run:\n\n"
                    + "node bridge.mjs serve\n\n"
                    + "Then click Reconnect above and paste the pairing key.\n\n"
                    + "Claude Code can stay in IntelliJ's terminal. Install the hooks for this project "
                    + "and restart Claude before sending a new prompt.\n\n"
                    + "If the bridge is already running, restart it to load the latest IDE support.");
            instructions.setEditable(false);
            instructions.setLineWrap(true);
            instructions.setWrapStyleWord(true);
            instructions.setOpaque(false);
            instructions.setFont(UIManager.getFont("Label.font"));
            setup.add(instructions, BorderLayout.CENTER);
            body.add(setup, "setup");
            body.add(browser.getComponent(), "kitchen");
            add(body, BorderLayout.CENTER);

            browser.getJBCefClient().getCefClient().addLoadHandler(new CefLoadHandlerAdapter() {
                @Override
                public void onLoadEnd(CefBrowser cefBrowser, CefFrame frame, int statusCode) {
                    if (!frame.isMain()) return;
                    show(statusCode >= 200 && statusCode < 400 ? "kitchen" : "setup",
                            "Start or restart the Simmer bridge, then reconnect.");
                }

                @Override
                public void onLoadError(CefBrowser cefBrowser, CefFrame frame, ErrorCode code,
                                        String errorText, String failedUrl) {
                    if (frame.isMain() && code != ErrorCode.ERR_ABORTED) {
                        show("setup", "The Simmer bridge is offline.");
                    }
                }
            });
            // Keep this embedded view on its kitchen page; it has no IDE command
            // bridge, external navigation or access to arbitrary local files.
            browser.getJBCefClient().getCefClient().addRequestHandler(new CefRequestHandlerAdapter() {
                @Override
                public boolean onBeforeBrowse(CefBrowser cefBrowser, CefFrame frame, CefRequest request,
                                              boolean userGesture, boolean isRedirect) {
                    return frame.isMain() && !request.getURL().equals(url);
                }
            });
        }

        void connect() {
            if (disposed) return;
            status.setText("Connecting to the kitchen…");
            cards.show(body, "setup");
            browser.loadURL(url);
        }

        private void show(String card, String message) {
            ToolWindowManager.getInstance(project).invokeLater(() -> {
                if (disposed || project.isDisposed()) return;
                status.setText(message);
                cards.show(body, card);
            });
        }

        @Override
        public void dispose() {
            disposed = true;
            Disposer.dispose(browser);
        }
    }
}
