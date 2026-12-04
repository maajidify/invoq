import { Container, getContainer } from "@cloudflare/containers";

export class InvoqApi extends Container {
  defaultPort = 8080;
  sleepAfter = "30m";
  enableInternet = true;

  constructor(ctx, env) {
    super(ctx, env);
    this.envVars = { BASE_URL: "https://invoq.golnk.in" };
    for (const name of ["FIREWORKS_API_KEY", "FIREWORKS_MODEL", "STRIPE_SECRET_KEY"]) {
      if (env[name]) this.envVars[name] = env[name];
    }
  }
}

export default {
  fetch(request, env) {
    return getContainer(env.API, "invoq").fetch(request);
  }
};
