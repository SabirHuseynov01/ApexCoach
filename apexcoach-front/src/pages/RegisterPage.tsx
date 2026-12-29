import AuthScreen from "../auth/AuthScreen";

import WebAuth from "../auth/WebAuth";

type Props = {
    desktop: boolean;
};

export default function RegisterPage({
                                         desktop,
                                     }: Props) {
    return desktop ? (
        <AuthScreen
            desktop
            mode="register"
        />
    ) : (
        <WebAuth signup />
    );
}