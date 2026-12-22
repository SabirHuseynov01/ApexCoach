import { Outlet } from "react-router-dom";
import SiteHeader from "./SiteHeader";

export default function SiteLayout() {
    return (
        <>
            <SiteHeader />
            <Outlet />
            <footer className="site-footer">
                <div className="container site-footer-inner">
                    <span>© 2026 ApexCoach</span>
                    <a href="https://github.com/SabirHuseynov01/ApexCoach" target="_blank" rel="noreferrer">
                        GitHub
                    </a>
                </div>
            </footer>
        </>
    );
}