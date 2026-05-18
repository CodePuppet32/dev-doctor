import type { FastifyPluginAsync } from "fastify";

export interface AuthContext {
  actorId: string;
  mode: "development" | "token";
  orgIds: string[];
}

declare module "fastify" {
  interface FastifyRequest {
    authContext: AuthContext;
  }
}

export const authContextPlugin: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", async (request) => {
    request.authContext = {
      actorId: "dev-user",
      mode: "development",
      orgIds: ["*"],
    };
  });
};
