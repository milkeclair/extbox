import { initialize } from "@extension/content/initialize";
import { start } from "./app/start";
import { layoutKeys } from "./storageKeys";

initialize(layoutKeys.id, start);
