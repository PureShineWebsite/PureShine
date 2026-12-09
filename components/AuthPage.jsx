import { Suspense } from "react";
import AuthForm from "./AuthForm";
import ForgotPasswordForm from "./ForgotPasswordForm";

// /login, /signup aur /forgot-password ka layout (track page jaisa)
export default function AuthPage({ mode, eyebrow, title, highlight, text }) {
  return (
    <>
      <section className="bg-linear-to-br from-[#0c2352] to-navy-deep px-20 pt-36 pb-70 text-center text-white desk:pt-44 desk:pb-80">
        <p className="rise text-(length:--min-sub) font-bold tracking-[0.25em] text-gold-light uppercase">{eyebrow}</p>
        <h1 className="rise title-section mt-8 font-bold">
          {title} <span className="text-gold-light">{highlight}</span>
        </h1>
        <p className="rise copy mx-auto mt-8 max-w-320 text-white/80">{text}</p>
      </section>

      <section className="wrap relative z-10 -mt-44 pb-48">
        <div className="card-shadow mx-auto max-w-380 rounded-[1.6rem] border border-navy/5 bg-white p-20 desk:p-28">
          <Suspense>
            {mode === "forgot" ? <ForgotPasswordForm /> : <AuthForm mode={mode} />}
          </Suspense>
        </div>
      </section>
    </>
  );
}
