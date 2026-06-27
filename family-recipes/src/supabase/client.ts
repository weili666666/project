/**
 * Supabase 客户端配置
 * 支持从环境变量读取配置（适用于 Vercel + Supabase 独立部署）
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// 从环境变量获取 Supabase 配置
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ 缺少 Supabase 配置，请检查 .env 文件或 Vercel 环境变量');
}

export const supabase = createClient<Database>(supabaseUrl || '', supabaseAnonKey || '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
