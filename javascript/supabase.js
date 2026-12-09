if (!window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("A biblioteca do Supabase não foi carregada.");
}

window.supabaseClient = window.supabase.createClient(
    "https://nuugmfbuczevhgfxjvno.supabase.co",
    "sb_publishable_3m_Wn0gg1P5BvVvxCx2CPA_9Blv61yC",
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);
