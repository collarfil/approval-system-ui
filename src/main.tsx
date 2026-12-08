import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { getStatus } from "@/shared/api/http";
import { store } from "@/app/store/store";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: true,
            // Don't retry errors the server meant (401/403/404/422).
            retry: (count, error) => {
                const status = getStatus(error);
                return (!status || status >= 500) && count < 2;
            },
        },
    },
});

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <BrowserRouter>
            <Provider store={store}>
                <QueryClientProvider client={queryClient}>
                    <App />
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            className: "!text-sm !rounded-xl !shadow-lg !border !border-slate-200",
                            duration: 4000,
                        }}
                    />
                </QueryClientProvider>
            </Provider>
        </BrowserRouter>
    </StrictMode>,
);
