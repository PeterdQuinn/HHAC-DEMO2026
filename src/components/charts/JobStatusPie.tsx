'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { jobTypeBreakdown } from '@/lib/data'

export default function JobStatusPie() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col">
      <div className="mb-2">
        <h3 className="font-semibold text-gray-900">Job Types</h3>
        <p className="text-sm text-gray-500 mt-0.5">Breakdown by service category</p>
      </div>
      <div className="flex-1 h-52 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={jobTypeBreakdown}
              cx="40%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {jobTypeBreakdown.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v: number) => [`${v}%`, '']}
              contentStyle={{ borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 13 }}
            />
            <Legend
              layout="vertical"
              verticalAlign="middle"
              align="right"
              iconType="circle"
              iconSize={8}
              formatter={(value) => <span style={{ fontSize: 12, color: '#6B7280' }}>{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
