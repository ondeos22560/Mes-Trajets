import {Capacitor,registerPlugin} from '@capacitor/core'
import {LocalNotifications} from '@capacitor/local-notifications'
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem'
import {Share} from '@capacitor/share'
import {createClient} from '@supabase/supabase-js'
import {get,set,del} from 'idb-keyval'
Object.assign(window,{native:Capacitor.isNativePlatform(),platform:Capacitor.getPlatform(),bg:registerPlugin('BackgroundGeolocation'),LocalNotifications,Filesystem,Directory,Encoding,Share,createClient,db:{get,set,del}})
