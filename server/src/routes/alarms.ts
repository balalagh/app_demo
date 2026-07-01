import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client.js';
import type { Alarm, InsertAlarm } from '../storage/database/shared/schema.js';

const router = Router();
const client = getSupabaseClient();

// GET /api/v1/alarms - 获取所有闹钟
router.get('/', async (req, res) => {
  try {
    const { data, error } = await client
      .from('alarms')
      .select('id, time, label, repeat_type, repeat_days, skip_holidays, enabled, created_at')
      .order('time', { ascending: true });
    
    if (error) throw new Error(`查询失败: ${error.message}`);
    
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// POST /api/v1/alarms - 创建闹钟
router.post('/', async (req, res) => {
  try {
    const { time, label, repeat_type, repeat_days, skip_holidays, enabled } = req.body as InsertAlarm;
    
    if (!time || !/^\d{2}:\d{2}$/.test(time)) {
      return res.status(400).json({ error: '时间格式无效，应为 HH:MM' });
    }
    
    const { data, error } = await client
      .from('alarms')
      .insert({
        time,
        label: label || '',
        repeat_type: repeat_type || 'once',
        repeat_days: repeat_days || '',
        skip_holidays: skip_holidays ?? false,
        enabled: enabled ?? true,
      })
      .select()
      .single();
    
    if (error) throw new Error(`创建失败: ${error.message}`);
    
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// PUT /api/v1/alarms/:id - 更新闹钟
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: '无效的闹钟 ID' });
    }
    
    const updateData: Partial<Alarm> = {};
    const { time, label, repeat_type, repeat_days, skip_holidays, enabled } = req.body;
    
    if (time !== undefined) {
      if (!/^\d{2}:\d{2}$/.test(time)) {
        return res.status(400).json({ error: '时间格式无效，应为 HH:MM' });
      }
      updateData.time = time;
    }
    if (label !== undefined) updateData.label = label;
    if (repeat_type !== undefined) updateData.repeat_type = repeat_type;
    if (repeat_days !== undefined) updateData.repeat_days = repeat_days;
    if (skip_holidays !== undefined) updateData.skip_holidays = skip_holidays;
    if (enabled !== undefined) updateData.enabled = enabled;
    
    updateData.updated_at = new Date();
    
    const { data, error } = await client
      .from('alarms')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw new Error(`更新失败: ${error.message}`);
    
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// DELETE /api/v1/alarms/:id - 删除闹钟
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: '无效的闹钟 ID' });
    }
    
    const { error } = await client
      .from('alarms')
      .delete()
      .eq('id', id);
    
    if (error) throw new Error(`删除失败: ${error.message}`);
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// POST /api/v1/alarms/:id/toggle - 切换闹钟开关
router.post('/:id/toggle', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: '无效的闹钟 ID' });
    }
    
    // 先获取当前状态
    const { data: current, error: fetchError } = await client
      .from('alarms')
      .select('enabled')
      .eq('id', id)
      .single();
    
    if (fetchError) throw new Error(`查询失败: ${fetchError.message}`);
    if (!current) return res.status(404).json({ error: '闹钟不存在' });
    
    const { data, error } = await client
      .from('alarms')
      .update({ enabled: !current.enabled, updated_at: new Date() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw new Error(`更新失败: ${error.message}`);
    
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
