import { defineConfig } from "@playwright/test";
const existingUrl=process.env.LIFE_APP_E2E_URL;
export default defineConfig({
 testDir:"./e2e",
 use:{baseURL:existingUrl??"http://127.0.0.1:4173",channel:"msedge",viewport:{width:390,height:844},acceptDownloads:true},
 webServer:existingUrl?undefined:{command:"npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock",url:"http://127.0.0.1:4173",reuseExistingServer:false,timeout:60000},
});
