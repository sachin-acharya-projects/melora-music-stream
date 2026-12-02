import { ReactNode } from "react"
import { View, StyleSheet, ViewStyle } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { AuroraBackground } from "@/components/ui/AuroraBackground"
import type { ImageSource } from "expo-image"
import { Colors } from "@/theme"

interface ScreenProps {
    children: ReactNode
    style?: ViewStyle
    backgroundUri?: string
    source?: ImageSource
    blurRadius?: number
    imageOpacity?: number
    tintOpacity?: number
    noBackground?: boolean
}

export function Screen({
    children,
    style,
    backgroundUri,
    source,
    blurRadius,
    imageOpacity,
    tintOpacity,
    noBackground,
}: ScreenProps) {
    const insets = useSafeAreaInsets()
    const padding = noBackground
        ? { paddingTop: 0, paddingBottom: 0 }
        : { paddingTop: insets.top, paddingBottom: insets.bottom }
    return (
        <View style={[styles.container, padding, style]}>
            {!noBackground && (
                <AuroraBackground
                    source={source}
                    uri={backgroundUri}
                    blurRadius={blurRadius}
                    imageOpacity={imageOpacity}
                    tintOpacity={tintOpacity}
                />
            )}
            <View style={styles.content}>{children}</View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    content: {
        flex: 1,
    },
})
