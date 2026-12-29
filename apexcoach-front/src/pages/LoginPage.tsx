import AuthScreen from "../auth/AuthScreen";

import WebAuth from "../auth/WebAuth";

type Props = {
    desktop: boolean;
};

export default function LoginPage({
                                      desktop,
                                  }: Props) {
    return desktop ? (
        <AuthScreen
            desktop
            mode="login"
        />
    ) : (
        <WebAuth signup={false} />
    );
}