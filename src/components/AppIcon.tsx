import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

export type AppIconName =
  | 'dashboard'
  | 'building'
  | 'shield'
  | 'menu'
  | 'bell'
  | 'search'
  | 'filter'
  | 'plus'
  | 'edit'
  | 'trash'
  | 'power'
  | 'check'
  | 'close'
  | 'back'
  | 'chevron-right'
  | 'eye'
  | 'eye-off'
  | 'lock'
  | 'mail'
  | 'phone'
  | 'user'
  | 'logout'
  | 'alert'
  | 'calendar'
  | 'users'
  | 'briefcase'
  | 'activity'
  | 'layers'
  | 'sliders';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  color = '#171717',
  style,
}) => {
  const s = size;
  const stroke = Math.max(1.5, Math.round(s * 0.085));

  const renderIcon = () => {
    switch (name) {
      // ── Dashboard (4 rounded grid cells - Lucide LayoutDashboard) ──
      case 'dashboard': {
        const gap = Math.round(s * 0.14);
        const cell = Math.round((s - gap) / 2);
        const r = Math.max(2, Math.round(cell * 0.25));
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
            </View>
          </View>
        );
      }

      // ── Building / Agency Management (Lucide Building2) ──
      case 'building': {
        const bW = Math.round(s * 0.85);
        const bH = Math.round(s * 0.95);
        const win = Math.max(2, Math.round(s * 0.12));
        const doorW = Math.round(s * 0.22);
        const doorH = Math.round(s * 0.3);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'flex-end' }}>
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: Math.max(2, Math.round(s * 0.1)),
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: Math.round(s * 0.1),
                paddingHorizontal: Math.round(s * 0.1),
              }}>
              <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-around' }}>
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
              </View>
              <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-around' }}>
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
              </View>
              {/* Door */}
              <View
                style={{
                  width: doorW,
                  height: doorH,
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                  borderWidth: stroke,
                  borderBottomWidth: 0,
                  borderColor: color,
                }}
              />
            </View>
          </View>
        );
      }

      // ── Shield Check (Lucide ShieldCheck) ──
      case 'shield': {
        const w = Math.round(s * 0.85);
        const h = Math.round(s * 0.95);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: w,
                height: h,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: Math.round(w * 0.4),
                borderTopRightRadius: Math.round(w * 0.4),
                borderBottomLeftRadius: Math.round(w * 0.5),
                borderBottomRightRadius: Math.round(w * 0.5),
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {/* Checkmark inside */}
              <View
                style={{
                  width: Math.round(w * 0.35),
                  height: Math.round(w * 0.2),
                  borderLeftWidth: stroke,
                  borderBottomWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '-45deg' }, { translateY: -Math.round(w * 0.05) }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Menu / Hamburger (3 clean lines) ──
      case 'menu': {
        const lineW = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-around', alignItems: 'center', paddingVertical: Math.round(s * 0.15) }}>
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
          </View>
        );
      }

      // ── Bell (Notification Bell) ──
      case 'bell': {
        const bW = Math.round(s * 0.7);
        const bH = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: Math.round(bW / 2),
                borderTopRightRadius: Math.round(bW / 2),
                borderBottomLeftRadius: 2,
                borderBottomRightRadius: 2,
              }}
            />
            {/* Clapper */}
            <View style={{ width: Math.round(s * 0.22), height: stroke, backgroundColor: color, borderRadius: 1, marginTop: 1 }} />
          </View>
        );
      }

      // ── Search (Magnifying Glass) ──
      case 'search': {
        const cS = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderRadius: cS / 2,
                borderWidth: stroke,
                borderColor: color,
                position: 'relative',
                top: -Math.round(s * 0.08),
                left: -Math.round(s * 0.08),
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: Math.round(s * 0.15),
                right: Math.round(s * 0.18),
                width: Math.round(s * 0.35),
                height: stroke,
                backgroundColor: color,
                borderRadius: stroke / 2,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );
      }

      // ── Filter (Funnel Filter) ──
      case 'filter': {
        return (
          <View style={{ width: s, height: s, justifyContent: 'center', alignItems: 'center', gap: Math.round(s * 0.14) }}>
            <View style={{ width: Math.round(s * 0.8), height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: Math.round(s * 0.5), height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: Math.round(s * 0.22), height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
          </View>
        );
      }

      // ── Plus (+) ──
      case 'plus': {
        const l = Math.round(s * 0.7);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: stroke, height: l, backgroundColor: color, borderRadius: stroke / 2, position: 'absolute' }} />
          </View>
        );
      }

      // ── Edit (Pencil) ──
      case 'edit': {
        const barL = Math.round(s * 0.6);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: barL,
                height: stroke + 2,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 2,
                transform: [{ rotate: '-45deg' }],
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: Math.round(s * 0.2),
                left: Math.round(s * 0.2),
                width: Math.round(s * 0.18),
                height: stroke,
                backgroundColor: color,
              }}
            />
          </View>
        );
      }

      // ── Trash (Trash Can) ──
      case 'trash': {
        const tW = Math.round(s * 0.65);
        const tH = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            {/* Top lid bar */}
            <View style={{ width: Math.round(s * 0.8), height: stroke, backgroundColor: color, borderRadius: stroke / 2, marginBottom: 2 }} />
            {/* Body */}
            <View
              style={{
                width: tW,
                height: tH,
                borderWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 3,
                borderBottomRightRadius: 3,
                borderTopWidth: 0,
                flexDirection: 'row',
                justifyContent: 'space-evenly',
                paddingTop: 2,
              }}>
              <View style={{ width: stroke - 0.5, height: '70%', backgroundColor: color }} />
              <View style={{ width: stroke - 0.5, height: '70%', backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Power / Standby Toggle ──
      case 'power': {
        const d = Math.round(s * 0.7);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: d,
                height: d,
                borderRadius: d / 2,
                borderWidth: stroke,
                borderColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: Math.round(s * 0.15),
                width: stroke,
                height: Math.round(s * 0.4),
                backgroundColor: color,
                borderRadius: stroke / 2,
              }}
            />
          </View>
        );
      }

      // ── Check (Checkmark) ──
      case 'check': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.5),
                height: Math.round(s * 0.3),
                borderLeftWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateY: -2 }],
              }}
            />
          </View>
        );
      }

      // ── Close / X ──
      case 'close': {
        const l = Math.round(s * 0.75);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2, transform: [{ rotate: '45deg' }] }} />
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2, position: 'absolute', transform: [{ rotate: '-45deg' }] }} />
          </View>
        );
      }

      // ── Back / Arrow Left (Chevron Left) ──
      case 'back': {
        const cS = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderLeftWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '45deg' }, { translateX: 2 }],
              }}
            />
          </View>
        );
      }

      // ── Chevron Right ──
      case 'chevron-right': {
        const cS = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderRightWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateX: -2 }],
              }}
            />
          </View>
        );
      }

      // ── Eye (Password Show) ──
      case 'eye': {
        const eW = Math.round(s * 0.85);
        const eH = Math.round(s * 0.45);
        const pS = Math.round(s * 0.22);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: eW,
                height: eH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: eH / 2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: pS, height: pS, borderRadius: pS / 2, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Eye Off (Password Hide) ──
      case 'eye-off': {
        const eW = Math.round(s * 0.85);
        const eH = Math.round(s * 0.45);
        const pS = Math.round(s * 0.22);
        const lineL = Math.round(s * 0.9);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: eW,
                height: eH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: eH / 2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: pS, height: pS, borderRadius: pS / 2, backgroundColor: color }} />
            </View>
            <View
              style={{
                position: 'absolute',
                width: lineL,
                height: stroke,
                backgroundColor: color,
                borderRadius: stroke / 2,
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      // ── Lock (Padlock) ──
      case 'lock': {
        const bW = Math.round(s * 0.7);
        const bH = Math.round(s * 0.5);
        const sW = Math.round(s * 0.42);
        const sH = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            {/* Shackle */}
            <View
              style={{
                width: sW,
                height: sH,
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
                borderTopLeftRadius: sW / 2,
                borderTopRightRadius: sW / 2,
                marginBottom: -1,
              }}
            />
            {/* Body */}
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: stroke + 1, height: stroke + 1, borderRadius: (stroke + 1) / 2, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Mail (Envelope) ──
      case 'mail': {
        const mW = Math.round(s * 0.85);
        const mH = Math.round(s * 0.62);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: mW,
                height: mH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                overflow: 'hidden',
              }}>
              {/* Fold line */}
              <View
                style={{
                  position: 'absolute',
                  top: -Math.round(mW * 0.28),
                  left: Math.round(mW * 0.2),
                  width: Math.round(mW * 0.55),
                  height: Math.round(mW * 0.55),
                  borderWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '45deg' }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Phone (Telephone Handset) ──
      case 'phone': {
        const pW = Math.round(s * 0.55);
        const pH = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: pW,
                height: pH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: Math.round(pW * 0.3),
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 3,
              }}>
              {/* Speaker bar */}
              <View style={{ width: Math.round(pW * 0.35), height: 1.5, backgroundColor: color, borderRadius: 1 }} />
              {/* Home button circle */}
              <View style={{ width: 4, height: 4, borderRadius: 2, borderWidth: 1, borderColor: color }} />
            </View>
          </View>
        );
      }

      // ── User / Profile ──
      case 'user': {
        const hS = Math.round(s * 0.38);
        const sW = Math.round(s * 0.7);
        const sH = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: hS,
                height: hS,
                borderRadius: hS / 2,
                borderWidth: stroke,
                borderColor: color,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: sW,
                height: sH,
                borderTopLeftRadius: sW / 2,
                borderTopRightRadius: sW / 2,
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      // ── Logout (Exit Door) ──
      case 'logout': {
        const dW = Math.round(s * 0.55);
        const dH = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, justifyContent: 'center' }}>
            {/* Door Frame */}
            <View
              style={{
                width: dW,
                height: dH,
                borderWidth: stroke,
                borderRightWidth: 0,
                borderColor: color,
                borderRadius: 2,
              }}
            />
            {/* Arrow exiting */}
            <View
              style={{
                position: 'absolute',
                right: 0,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <View style={{ width: Math.round(s * 0.45), height: stroke, backgroundColor: color }} />
              <View
                style={{
                  width: Math.round(s * 0.22),
                  height: Math.round(s * 0.22),
                  borderTopWidth: stroke,
                  borderRightWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '45deg' }, { translateX: -1 }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Alert (Warning Triangle) ──
      case 'alert': {
        const tW = Math.round(s * 0.85);
        const tH = Math.round(s * 0.8);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: tW,
                height: tH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: stroke, height: Math.round(tH * 0.35), backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke + 1, height: stroke + 1, borderRadius: 1, backgroundColor: color, marginTop: 2 }} />
            </View>
          </View>
        );
      }

      // ── Calendar ──
      case 'calendar': {
        const cW = Math.round(s * 0.8);
        const cH = Math.round(s * 0.75);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cW,
                height: cH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                paddingTop: 3,
              }}>
              <View style={{ width: '100%', height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Users ──
      case 'users': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.35),
                height: Math.round(s * 0.35),
                borderRadius: Math.round(s * 0.35) / 2,
                borderWidth: stroke,
                borderColor: color,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: Math.round(s * 0.7),
                height: Math.round(s * 0.3),
                borderTopLeftRadius: Math.round(s * 0.35),
                borderTopRightRadius: Math.round(s * 0.35),
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      // ── Briefcase ──
      case 'briefcase': {
        const bW = Math.round(s * 0.8);
        const bH = Math.round(s * 0.6);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.35),
                height: Math.round(s * 0.2),
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
                borderTopLeftRadius: 2,
                borderTopRightRadius: 2,
              }}
            />
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                marginTop: -1,
              }}
            />
          </View>
        );
      }

      // ── Activity / Pulse ──
      case 'activity': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Math.max(1.5, Math.round(s * 0.1)) }}>
              <View style={{ width: stroke, height: Math.round(s * 0.35), backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke, height: Math.round(s * 0.72), backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke, height: Math.round(s * 0.45), backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke, height: Math.round(s * 0.6), backgroundColor: color, borderRadius: 1 }} />
            </View>
          </View>
        );
      }

      // ── Layers / Departments ──
      case 'layers': {
        const w = Math.round(s * 0.78);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center', gap: Math.max(2, Math.round(s * 0.12)) }}>
            <View style={{ width: w, height: stroke, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: w, height: stroke, backgroundColor: color, borderRadius: 1 }} />
            <View style={{ width: w, height: stroke, backgroundColor: color, borderRadius: 1 }} />
          </View>
        );
      }

      // ── Sliders / System Settings ──
      case 'sliders': {
        const lineW = Math.round(s * 0.78);
        const knob = Math.max(4, Math.round(s * 0.2));
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-around', alignItems: 'center' }}>
            <View style={{ width: lineW, height: stroke, backgroundColor: color, justifyContent: 'center' }}>
              <View style={{ width: knob, height: knob, borderRadius: knob / 2, backgroundColor: color, marginLeft: Math.round(lineW * 0.2) }} />
            </View>
            <View style={{ width: lineW, height: stroke, backgroundColor: color, justifyContent: 'center' }}>
              <View style={{ width: knob, height: knob, borderRadius: knob / 2, backgroundColor: color, marginLeft: Math.round(lineW * 0.6) }} />
            </View>
            <View style={{ width: lineW, height: stroke, backgroundColor: color, justifyContent: 'center' }}>
              <View style={{ width: knob, height: knob, borderRadius: knob / 2, backgroundColor: color, marginLeft: Math.round(lineW * 0.35) }} />
            </View>
          </View>
        );
      }

      default:
        return <View style={{ width: s, height: s }} />;
    }
  };

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {renderIcon()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
