import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {createApp} from './engine.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.umask(0o077)
const app=createApp(process.env.DB_FILE||'fushar.sqlite')
createServer(app.handle).listen(Number(process.env.PORT||3000),'0.0.0.0')
