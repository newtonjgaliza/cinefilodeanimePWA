"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSignUp && password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      router.push("/");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "";
      if (code === "auth/user-not-found" || code === "auth/invalid-credential") {
        setError("E-mail ou senha incorretos.");
      } else if (code === "auth/email-already-in-use") {
        setError("Este e-mail já está sendo utilizado.");
      } else if (code === "auth/weak-password") {
        setError("A senha deve ter pelo menos 6 caracteres.");
      } else if (code === "auth/invalid-email") {
        setError("O e-mail inserido é inválido.");
      } else {
        setError("Ocorreu um erro ao autenticar. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      router.push("/");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "";
      if (code === "auth/unauthorized-domain") {
        setError(
          "Domínio ainda não autorizado no Firebase Auth. Adicione este domínio em Authentication > Settings > Authorized domains."
        );
      } else if (code !== "auth/popup-closed-by-user") {
        setError("Não foi possível entrar com o Google.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-[#232732] bg-[#13161D] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 h-16 w-16 overflow-hidden rounded-full border-2 border-[#4ADE80]/60 bg-[#0F291A] shadow-[0_0_20px_rgba(74,222,128,0.2)]">
            <Image
              src="/icons/Icon-192.png"
              alt="Cinéfilo de Anime"
              width={64}
              height={64}
              className="h-full w-full object-cover"
            />
          </div>
          <h1 className="text-xl font-bold text-white">
            {isSignUp ? "Criar Conta" : "Entrar no Cinéfilo de Anime"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Use a mesma conta do app Android para sincronizar seus animes e mangás.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Nome
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-400/60"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-400/60"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Senha
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-400/60"
            />
          </div>

          {isSignUp && (
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Confirmar Senha
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-amber-400/60"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#4ADE80] py-3 text-sm font-bold text-[#0C0E13] transition hover:bg-[#3CE776] disabled:opacity-60"
          >
            {loading ? "Aguarde..." : isSignUp ? "Cadastrar" : "Entrar"}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-zinc-800" />
          <span className="mx-3 shrink text-xs text-zinc-500">ou</span>
          <div className="flex-grow border-t border-zinc-800" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
        >
          Continuar com Google
        </button>

        <div className="flex flex-col items-center gap-2 pt-2 text-xs text-zinc-400">
          <button
            type="button"
            onClick={() => {
              setIsSignUp((prev) => !prev);
              setError(null);
            }}
            className="text-[#4ADE80] hover:underline"
          >
            {isSignUp
              ? "Já tem conta? Fazer login"
              : "Não tem conta? Cadastre-se"}
          </button>
          <Link href="/" className="text-zinc-500 hover:text-zinc-300">
            Continuar como convidado
          </Link>
        </div>
      </div>
    </main>
  );
}
