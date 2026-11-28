// Enable only after SMTP, confirmation templates and customer onboarding pass the real mail test.
export const buyerSignupEnabled =
  import.meta.env.VITE_CUSTOMER_SIGNUP === "true" ||
  (import.meta.env.VITE_LOCAL_MVP_FIXTURE === "true" &&
    window.location.hostname === "127.0.0.1");
