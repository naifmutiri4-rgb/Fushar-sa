import {storage} from './tenant.mjs'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {createApp} from './engine.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.umask(0o077)
const app=createApp(storage().db)
createServer(app.handle).listen(Number(process.env.PORT||3000),'0.0.0.0')
