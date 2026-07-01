import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Platform,
} from 'react-native';
import { Screen } from '@/components/Screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';

const EXPO_PUBLIC_BACKEND_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

const REPEAT_OPTIONS = [
  { value: 'once', label: '仅一次' },
  { value: 'daily', label: '每天' },
  { value: 'weekdays', label: '工作日' },
  { value: 'weekends', label: '周末' },
  { value: 'custom', label: '自定义' },
];

const DAY_OPTIONS = [
  { value: 0, label: '日' },
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
];

export default function AlarmEditScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const { id } = useSafeSearchParams<{ id?: number }>();
  const isEdit = id !== undefined;

  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(0);
  const [label, setLabel] = useState('');
  const [repeatType, setRepeatType] = useState('once');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [skipHolidays, setSkipHolidays] = useState(false);
  const [loading, setLoading] = useState(false);

  // 编辑模式：加载闹钟数据
  useEffect(() => {
    if (isEdit && id) {
      const loadAlarm = async () => {
        try {
          /**
           * 服务端文件：server/src/routes/alarms.ts
           * 接口：GET /api/v1/alarms
           */
          const response = await fetch(`${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms`);
          if (!response.ok) throw new Error('获取闹钟失败');
          const alarms = await response.json();
          const alarm = alarms.find((a: { id: number }) => a.id === id);
          if (alarm) {
            const [h, m] = alarm.time.split(':').map(Number);
            setHour(h);
            setMinute(m);
            setLabel(alarm.label || '');
            setRepeatType(alarm.repeat_type);
            setSkipHolidays(alarm.skip_holidays);
            if (alarm.repeat_days) {
              setSelectedDays(alarm.repeat_days.split(',').map(Number));
            }
          }
        } catch (error) {
          console.error('加载闹钟失败:', error);
        }
      };
      loadAlarm();
    }
  }, [id, isEdit]);

  // 保存闹钟
  const handleSave = useCallback(async () => {
    if (loading) return;
    setLoading(true);

    const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    const repeat_days = repeatType === 'custom' ? selectedDays.join(',') : '';

    try {
      if (isEdit && id) {
        /**
         * 服务端文件：server/src/routes/alarms.ts
         * 接口：PUT /api/v1/alarms/:id
         * Path 参数：id: number
         * Body 参数：time: string, label: string, repeat_type: string, repeat_days: string, skip_holidays: boolean
         */
        const response = await fetch(
          `${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms/${id}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              time,
              label,
              repeat_type: repeatType,
              repeat_days,
              skip_holidays: skipHolidays,
            }),
          }
        );
        if (!response.ok) throw new Error('更新失败');
      } else {
        /**
         * 服务端文件：server/src/routes/alarms.ts
         * 接口：POST /api/v1/alarms
         * Body 参数：time: string, label: string, repeat_type: string, repeat_days: string, skip_holidays: boolean
         */
        const response = await fetch(`${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/alarms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            time,
            label,
            repeat_type: repeatType,
            repeat_days,
            skip_holidays: skipHolidays,
          }),
        });
        if (!response.ok) throw new Error('创建失败');
      }
      router.back();
    } catch (error) {
      console.error('保存闹钟失败:', error);
      alert('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  }, [hour, minute, label, repeatType, selectedDays, skipHolidays, isEdit, id, loading, router]);

  // 时间滚轮
  const renderTimePicker = () => (
    <View style={styles.timePicker}>
      <View style={styles.timeColumn}>
        <Text style={styles.timePickerLabel}>时</Text>
        <ScrollView
          style={styles.timeScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.timeScrollContent}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.timeItem, hour === i && styles.timeItemSelected]}
              onPress={() => setHour(i)}
            >
              <Text style={[styles.timeItemText, hour === i && styles.timeItemTextSelected]}>
                {i.toString().padStart(2, '0')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <Text style={styles.timeColon}>:</Text>
      <View style={styles.timeColumn}>
        <Text style={styles.timePickerLabel}>分</Text>
        <ScrollView
          style={styles.timeScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.timeScrollContent}
        >
          {Array.from({ length: 60 }, (_, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.timeItem, minute === i && styles.timeItemSelected]}
              onPress={() => setMinute(i)}
            >
              <Text style={[styles.timeItemText, minute === i && styles.timeItemTextSelected]}>
                {i.toString().padStart(2, '0')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );

  // 重复类型选择
  const renderRepeatType = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>重复</Text>
      <View style={styles.repeatOptions}>
        {REPEAT_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[styles.repeatOption, repeatType === option.value && styles.repeatOptionSelected]}
            onPress={() => setRepeatType(option.value)}
          >
            <Text style={[styles.repeatOptionText, repeatType === option.value && styles.repeatOptionTextSelected]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // 自定义星期选择
  const renderCustomDays = () => {
    if (repeatType !== 'custom') return null;
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>选择星期</Text>
        <View style={styles.daysRow}>
          {DAY_OPTIONS.map((day) => (
            <TouchableOpacity
              key={day.value}
              style={[styles.dayItem, selectedDays.includes(day.value) && styles.dayItemSelected]}
              onPress={() => {
                setSelectedDays((prev) =>
                  prev.includes(day.value)
                    ? prev.filter((d) => d !== day.value)
                    : [...prev, day.value]
                );
              }}
            >
              <Text style={[styles.dayItemText, selectedDays.includes(day.value) && styles.dayItemTextSelected]}>
                {day.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  // 跳过节假日选项
  const renderSkipHolidays = () => (
    <View style={styles.section}>
      <View style={styles.switchRow}>
        <View style={styles.switchLabel}>
          <Text style={styles.switchTitle}>跳过法定节假日</Text>
          <Text style={styles.switchDesc}>节假日当天不响铃</Text>
        </View>
        <Switch
          value={skipHolidays}
          onValueChange={setSkipHolidays}
          trackColor={{ false: '#E5E5E5', true: '#4F46E5' }}
          thumbColor="#FFFFFF"
        />
      </View>
    </View>
  );

  return (
    <Screen safeAreaEdges={['left', 'right', 'bottom']}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome6 name="chevron-left" size={20} color="#111111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isEdit ? '编辑闹钟' : '新建闹钟'}</Text>
        <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>保存</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {renderTimePicker()}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>标签</Text>
          <TouchableOpacity
            style={styles.labelInput}
            onPress={() => {
              const newLabel = label === '' ? '闹钟' : label;
              setLabel(newLabel === '闹钟' ? '' : newLabel);
            }}
          >
            <Text style={[styles.labelText, !label && styles.labelPlaceholder]}>
              {label || '点击添加标签'}
            </Text>
          </TouchableOpacity>
        </View>

        {renderRepeatType()}
        {renderCustomDays()}
        {renderSkipHolidays()}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111111',
  },
  saveButton: {
    padding: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4F46E5',
  },
  content: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  timePicker: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ECECEC',
    paddingVertical: 24,
    marginBottom: 16,
  },
  timeColumn: {
    alignItems: 'center',
  },
  timePickerLabel: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 8,
  },
  timeScroll: {
    height: 120,
    width: 60,
  },
  timeScrollContent: {
    paddingVertical: 40,
  },
  timeItem: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeItemSelected: {
    backgroundColor: '#F0F0FF',
    borderRadius: 8,
  },
  timeItemText: {
    fontSize: 20,
    color: '#888888',
  },
  timeItemTextSelected: {
    fontSize: 28,
    fontWeight: '300',
    color: '#4F46E5',
  },
  timeColon: {
    fontSize: 36,
    fontWeight: '200',
    color: '#111111',
    marginHorizontal: 16,
    marginTop: 20,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ECECEC',
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111111',
    marginBottom: 12,
  },
  labelInput: {
    backgroundColor: '#F7F7F7',
    borderRadius: 8,
    padding: 12,
  },
  labelText: {
    fontSize: 15,
    color: '#111111',
  },
  labelPlaceholder: {
    color: '#AAAAAA',
  },
  repeatOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  repeatOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F7F7F7',
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  repeatOptionSelected: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  repeatOptionText: {
    fontSize: 14,
    color: '#888888',
    fontWeight: '500',
  },
  repeatOptionTextSelected: {
    color: '#FFFFFF',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayItem: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F7F7F7',
    borderWidth: 1,
    borderColor: '#ECECEC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayItemSelected: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  dayItemText: {
    fontSize: 14,
    color: '#888888',
    fontWeight: '500',
  },
  dayItemTextSelected: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111111',
  },
  switchDesc: {
    fontSize: 13,
    color: '#888888',
    marginTop: 2,
  },
});
