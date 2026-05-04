/**
 * TextInputModal — Android-safe replacement for Alert.prompt.
 *
 * Shows a bottom-sheet modal with a TextInput, confirm and cancel buttons.
 * Drop-in for every Alert.prompt call in the app.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAppColors, radius, spacing, typography } from '../theme/theme';

export interface TextInputModalProps {
  visible: boolean;
  title: string;
  message?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export default function TextInputModal({
  visible,
  title,
  message,
  placeholder = '',
  defaultValue = '',
  confirmText = 'OK',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: TextInputModalProps) {
  const C = useAppColors();
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<TextInput>(null);
  const slideAnim = useRef(new Animated.Value(300)).current;

  // Reset value whenever modal opens with a new defaultValue
  useEffect(() => {
    if (visible) {
      setValue(defaultValue);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 6,
      }).start(() => {
        // Auto-focus after animation
        setTimeout(() => inputRef.current?.focus(), 50);
      });
    } else {
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, defaultValue]);

  const handleConfirm = () => {
    Keyboard.dismiss();
    onConfirm(value);
  };

  const handleCancel = () => {
    Keyboard.dismiss();
    onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleCancel}
    >
      <Pressable style={styles.overlay} onPress={handleCancel}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kvAvoider}
        >
          <Animated.View
            style={[
              styles.sheet,
              { backgroundColor: C.bg2, transform: [{ translateY: slideAnim }] },
            ]}
            // Prevent taps on the sheet from dismissing
            onStartShouldSetResponder={() => true}
          >
            {/* Handle */}
            <View style={[styles.handle, { backgroundColor: C.bg5 }]} />

            {/* Title */}
            <Text style={[styles.title, { color: C.text }]}>{title}</Text>

            {/* Optional message */}
            {!!message && (
              <Text style={[styles.message, { color: C.textSecondary }]}>{message}</Text>
            )}

            {/* Text input */}
            <TextInput
              ref={inputRef}
              style={[
                styles.input,
                {
                  backgroundColor: C.bg3,
                  color: C.text,
                  borderColor: C.border,
                },
              ]}
              value={value}
              onChangeText={setValue}
              placeholder={placeholder}
              placeholderTextColor={C.textTertiary}
              returnKeyType="done"
              onSubmitEditing={handleConfirm}
              autoCorrect={false}
              selectTextOnFocus
            />

            {/* Buttons */}
            <View style={styles.buttons}>
              <TouchableOpacity
                style={[styles.btn, styles.btnCancel, { borderColor: C.border }]}
                onPress={handleCancel}
                activeOpacity={0.7}
              >
                <Text style={[styles.btnText, { color: C.textSecondary }]}>{cancelText}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btn, styles.btnConfirm, { backgroundColor: C.accent }]}
                onPress={handleConfirm}
                activeOpacity={0.7}
              >
                <Text style={[styles.btnText, { color: '#fff', fontWeight: '700' }]}>
                  {confirmText}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  kvAvoider: {
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: spacing.xl,
    paddingBottom: 40,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  title: {
    ...typography.title3,
    fontWeight: '700',
    marginBottom: 4,
  },
  message: {
    ...typography.subhead,
    marginBottom: 8,
  },
  input: {
    ...typography.body,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 16,
    marginBottom: 20,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    borderWidth: 1,
  },
  btnConfirm: {},
  btnText: {
    ...typography.subhead,
    fontWeight: '600',
  },
});
