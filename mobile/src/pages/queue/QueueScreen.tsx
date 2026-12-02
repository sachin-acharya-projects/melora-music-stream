import { FlatList } from "react-native"
import { ScreenHeader } from "@/components/ui/ScreenHeader"
import { SongRow } from "@/components/SongRow"
import { Screen } from "@/components/ui/Screen"
import { BACKGROUNDS } from "@/config/backgrounds"
import { usePlayerStore } from "@/store/playerStore"

import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import type { RootStackParamList } from "@/navigation/types"

export function QueueScreen({
    navigation,
}: {
    navigation: NativeStackScreenProps<RootStackParamList, "Queue">["navigation"]
}) {
    const queue = usePlayerStore((s) => s.queue)
    const removeFromQueue = usePlayerStore((s) => s.removeFromQueue)

    return (
        <Screen source={BACKGROUNDS.queue}>
            <ScreenHeader title='Queue' onBack={navigation.goBack} />
            <FlatList
                data={queue}
                keyExtractor={(s) => s.id}
                renderItem={({ item, index }) => (
                    <SongRow
                        song={item}
                        removable='queue'
                        onRemove={() => removeFromQueue(index)}
                    />
                )}
                contentContainerStyle={{ paddingBottom: 40 }}
                ListEmptyComponent={<ScreenHeader title='Nothing queued' />}
            />
        </Screen>
    )
}
