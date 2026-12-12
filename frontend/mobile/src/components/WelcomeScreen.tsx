import { useRef, useState } from 'react';
import {
  ImageBackground,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type ScrollViewInstance,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';

const welcomeImages = [
  require('../../assets/front1.jpg'),
  require('../../assets/front2.jpg'),
  require('../../assets/front3.jpg'),
  require('../../assets/front4.jpg'),
];

export default function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const carousel = useRef<ScrollViewInstance | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setActiveImage(Math.max(0, Math.min(welcomeImages.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))));
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={carousel}
        style={StyleSheet.absoluteFill}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        onMomentumScrollEnd={onScrollEnd}
        accessibilityLabel="Swipe through Nepal travel photos"
      >
        {welcomeImages.map((image, index) => (
          <ImageBackground
            key={index}
            source={image}
            resizeMode="cover"
            style={[styles.slide, { width, height }]}
            imageStyle={styles.image}
            accessible
            accessibilityLabel={`Nepal mountain landscape ${index + 1} of ${welcomeImages.length}`}
          />
        ))}
      </ScrollView>

      <View pointerEvents="none" style={styles.shade} />

      <View style={[styles.copy, { bottom: Math.max(225, height * 0.29) }]}>
        <Text style={styles.eyebrow}>Smart Travel Across Nepal</Text>
        <Text style={styles.title}>Every valley and{'\n'}peak, one route away.</Text>
      </View>

      <View style={[styles.dots, { bottom: Math.max(181, height * 0.215) }]} accessibilityLabel={`Photo ${activeImage + 1} of ${welcomeImages.length}`}>
        {welcomeImages.map((_, index) => (
          <Pressable
            key={index}
            onPress={() => carousel.current?.scrollTo({ x: width * index, animated: true })}
            style={[styles.dot, activeImage === index && styles.activeDot]}
            accessibilityRole="button"
            accessibilityLabel={`Show photo ${index + 1}`}
            accessibilityState={{ selected: activeImage === index }}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.primary} onPress={() => router.push('/login')} accessibilityRole="button">
          <Text style={styles.primaryText}>Login</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => router.push('/signup')} accessibilityRole="button">
          <Text style={styles.secondaryText}>Sign up</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#071718', overflow: 'hidden' },
  slide: { flex: 1 },
  image: { width: '100%', height: '100%' },
  shade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(3, 18, 20, 0.28)' },
  copy: { position: 'absolute', left: 18, right: 18 },
  eyebrow: { color: '#63d2d0', fontSize: 11, fontWeight: '500', marginBottom: 9 },
  title: { color: '#fff', fontSize: 27, fontWeight: '800', lineHeight: 33, letterSpacing: -0.5 },
  dots: { position: 'absolute', left: 18, flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.55)' },
  activeDot: { width: 20, backgroundColor: '#fff' },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 10, paddingHorizontal: 18, paddingTop: 28, paddingBottom: 30, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: '#fff' },
  primary: { minHeight: 44, borderRadius: 25, backgroundColor: '#005e5a', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  secondary: { minHeight: 44, borderRadius: 25, borderWidth: 1, borderColor: '#becdce', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#005e5a', fontSize: 13, fontWeight: '500' },
});
