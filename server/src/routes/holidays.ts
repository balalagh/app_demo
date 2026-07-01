import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client.js';

const router = Router();
const client = getSupabaseClient();

// GET /api/v1/holidays - 获取指定年份的节假日列表
// Query: year?: number (默认当前年份)
router.get('/', async (req, res) => {
  try {
    const year = req.query.year ? parseInt(req.query.year as string, 10) : new Date().getFullYear();
    
    if (isNaN(year)) {
      return res.status(400).json({ error: '无效的年份' });
    }
    
    const { data, error } = await client
      .from('holidays')
      .select('date, name')
      .eq('year', year)
      .order('date', { ascending: true });
    
    if (error) throw new Error(`查询失败: ${error.message}`);
    
    // 返回去重后的日期列表
    const dates = [...new Set((data || []).map(h => h.date))];
    
    res.json({ year, dates });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// GET /api/v1/holidays/check - 检查指定日期是否为节假日
// Query: date: string (YYYY-MM-DD 格式)
router.get('/check', async (req, res) => {
  try {
    const date = req.query.date as string;
    
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: '日期格式无效，应为 YYYY-MM-DD' });
    }
    
    const { data, error } = await client
      .from('holidays')
      .select('date, name')
      .eq('date', date)
      .maybeSingle();
    
    if (error) throw new Error(`查询失败: ${error.message}`);
    
    res.json({
      date,
      is_holiday: !!data,
      holiday_name: data?.name || null,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
