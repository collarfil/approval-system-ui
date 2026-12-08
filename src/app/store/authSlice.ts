import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { clearSession, getSession, saveSession, type Session } from "@/shared/auth/session";

interface AuthState {
    session: Session | null;
}

const initialState: AuthState = { session: getSession() };

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        signedIn(state, action: PayloadAction<Session>) {
            saveSession(action.payload);
            state.session = action.payload;
        },
        signedOut(state) {
            clearSession();
            state.session = null;
        },
    },
});

export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
