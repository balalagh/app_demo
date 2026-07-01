import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';

const EXPO_PUBLIC_BACKEND_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

interface Alarm {
  id: number;
  time: string;
  label: string;
  repeat_type: string;
  repeat_days: string;
  skip_holidays: boolean;
  enabled: boolean;
  created_at: string;
}

const REPEAT_LABELS: Record<string, string> = {
  once: '仅一次',
  daily: '每天',
  weekdays: '工作日',
  weekends: '周末',
  custom: '自定义',
};

const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function getRepeatText(alarm: Alarm): string {
  if (alarm.repeat_type === 'custom' && alarm.repeat_days) {
    const days = alarm.repeat_days.split(',').map(Number);
    return days.map(d => `周${DAY_NAMES[d]}`).join(' ');
  }
  return REPEAT_LABELS[alarm.repeat_type] || '仅一次';
}

export default function AlarmListScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  // 更新时间
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 获取闹钟列表
  const fetchAlarms = useCallback(async () => {
    try {
      /**
       * 服务端文件：server/src/routes/alarms.ts
       * 接口：GET /api/v1/alarms
       */
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms`);
      if (!response.ok) throw new Error('获取闹钟列表失败');
      const data = await response.json();
      setAlarms(data);
    } catch (error) {
      console.error('获取闹钟失败:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAlarms();
    }, [fetchAlarms])
  );

  // 切换闹钟开关
  const toggleAlarm = async (id: number) => {
    try {
      /**
       * 服务端文件：server/src/routes/alarms.ts
       * 接口：POST /api/v1/alarms/:id/toggle
       * Path 参数：id: number
       */
      const response = await fetch(
        `${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms/${id}/toggle`,
        { method: 'POST' }
      );
      if (!response.ok) throw new Error('切换失败');
      await fetchAlarms();
    } catch (error) {
      console.error('切换闹钟失败:', error);
    }
  };

  // 删除闹钟
  const deleteAlarm = (id: number) => {
    Alert.alert('删除闹钟', '确定要删除这个闹钟吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            /**
             * 服务端文件：server/src/routes/alarms.ts
             * 接口：DELETE /api/v1/alarms/:id
             * Path 参数：id: number
             */
            const response = await fetch(
              `${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms/${id}`,
              { method: 'DELETE' }
            );
            if (!response.ok) throw new Error('删除失败');
            await fetchAlarms();
          } catch (error) {
            console.error('删除闹钟失败:', error);
          }
        },
      },
    ]);
  };

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const formatDate = (date: Date) => {
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const weekDay = DAY_NAMES[date.getDay()];
    return `${month}月${day}日 周${weekDay}`;
  };

  const renderAlarmItem = ({ item }: { item: Alarm }) => (
    <TouchableOpacity
      style={[styles.alarmCard, !item.enabled && styles.alarmCardDisabled]}
      onPress={() => router.push('/alarm-edit', { id: item.id })}
      onLongPress={() => deleteAlarm(item.id)}
    >
      <View style={styles.alarmTimeSection}>
        <Text style={[styles.alarmTime, !item.enabled && styles.textDisabled]}>
          {item.time}
        </Text>
        <View style={styles.alarmInfoRow}>
          <Text style={[styles.alarmLabel, !item.enabled && styles.textDisabled]}>
            {item.label || '闹钟'}
          </Text>
          {item.skip_holidays && (
            <View style={styles.holidayBadge}>
              <Text style={styles.holidayBadgeText}>跳过节假日</Text>
            </View>
          )}
        </View>
        <Text style={[styles.repeatText, !item.enabled && styles.textDisabled]}>
          {getRepeatText(item)}
        </Text>
      </View>
      <View style={styles.alarmToggleSection}>
        <Switch
          value={item.enabled}
          onValueChange={() => toggleAlarm(item.id)}
          trackColor={{ false: '#E5E5E5', true: '#4F46E5' }}
          thumbColor="#FFFFFF"
        />
      </View>
    </TouchableOpacity>
  );

  return (
    <Screen safeAreaEdges={['left', 'right', 'bottom']}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
        <Text style={styles.currentTimeText}>{formatTime(currentTime)}</Text>
      </View>

      <View style={styles.content}>
        {alarms.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome6 name="bell-slash" size={48} color="#CCCCCC" />
            <Text style={styles.emptyText}>暂无闹钟</Text>
            <Text style={styles.emptySubText}>点击下方按钮添加闹钟</Text>
          </View>
        ) : (
          <FlatList
            data={alarms}
            renderItem={renderAlarmItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/alarm-edit')}
      >
        <FontAwesome6 name="plus" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
  },
  dateText: {
    fontSize: 14,
    color: '#888888',
    fontWeight: '500',
  },
  currentTimeText: {
    fontSize: 56,
    fontWeight: '200',
    color: '#111111',
    letterSpacing: -2,
    marginTop: 8,
  },
  content: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  alarmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ECECEC',
    padding: 20,
    marginBottom: 12,
  },
  alarmCardDisabled: {
    opacity: 0.5,
  },
  alarmTimeSection: {
    flex: 1,
  },
  alarmTime: {
    fontSize: 36,
    fontWeight: '300',
    color: '#111111',
    letterSpacing: -1,
  },
  alarmInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  alarmLabel: {
    fontSize: 14,
    color: '#888888',
  },
  holidayBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  holidayBadgeText: {
    fontSize: 11,
    color: '#92400E',
    fontWeight: '500',
  },
  repeatText: {
    fontSize: 12,
    color: '#AAAAAA',
    marginTop: 4,
  },
  textDisabled: {
    color: '#CCCCCC',
  },
  alarmToggleSection: {
    paddingLeft: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#888888',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: '#AAAAAA',
    marginTop: 8,
  },
  addButton: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
