import { createRootRoute, createRoute, createRouter, RouterProvider, Outlet, Link } from "@tanstack/react-router";
import { TrainingPage } from "./features/training/ui/TrainingPage";
import { MusicPage } from "./features/music/ui/MusicPage";
import { Dashboard } from "./app/Dashboard";
import { House, Dumbbell, Headphones } from "lucide-react";
function AppShell(){return <><header className="border-b border-border bg-card"><nav aria-label="Модули Life" className="mx-auto flex max-w-xl gap-1 px-2 py-1"><Link to="/" activeOptions={{exact:true}} activeProps={{className:"bg-brand-soft text-brand"}} className="flex min-h-11 items-center gap-1.5 rounded-[4px] px-2.5 max-[360px]:px-1.5 text-sm font-medium"><House size={18}/>Главная</Link><Link to="/training" activeProps={{className:"bg-brand-soft text-brand"}} className="flex min-h-11 items-center gap-1.5 rounded-[4px] px-2.5 max-[360px]:px-1.5 text-sm font-medium"><Dumbbell size={18}/>Тренировки</Link><Link to="/music" activeProps={{className:"bg-brand-soft text-brand"}} className="flex min-h-11 items-center gap-1.5 rounded-[4px] px-2.5 max-[360px]:px-1.5 text-sm font-medium"><Headphones size={18}/>Музыка</Link></nav></header><Outlet/></>;}
const rootRoute = createRootRoute({ component: AppShell });
const indexRoute = createRoute({getParentRoute:()=>rootRoute,path:"/",component:Dashboard});
const trainingRoute=createRoute({getParentRoute:()=>rootRoute,path:"/training",component:TrainingPage});
const musicRoute=createRoute({getParentRoute:()=>rootRoute,path:"/music",component:MusicPage});
const router=createRouter({routeTree:rootRoute.addChildren([indexRoute,trainingRoute,musicRoute])});
declare module "@tanstack/react-router" { interface Register { router: typeof router } }
export default function App(){ return <RouterProvider router={router}/>; }
