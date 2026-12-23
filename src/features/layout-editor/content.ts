import { initialize } from "@extension/content/initialize";
import { start } from "./app/start";
import { layoutKeys } from "./storage/storageKeys";

initialize(layoutKeys.id, start);
