import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const GoogleClientId = process.env.GOOGLE_CLIENT_ID || "";
const GoogleSecretId = process.env.GOOGLE_CLIENT_SECRET || "";

export const authOptions = {
  session: {
    strategy: "jwt" as const,
  },
  providers: [
    GoogleProvider({
      clientId: GoogleClientId,
      clientSecret: GoogleSecretId,
    }),
  ],
  callbacks: {
    async session({ session, token }: { session: any; token: any }) {
      if (session.user) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
