import { RateLimiterRedis } from "rate-limiter-flexible";
import { redis } from "./redis";

export const rateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: "bias-analyzer",
  points: 10, // 10 requests
  duration: 60, // per 60 seconds
});
