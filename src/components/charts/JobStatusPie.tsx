'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface JobStatusPieProps {
  data: { name: string; value: number; color: string; count: number }[]
}

export default function JobStatusPie({ data }: JobStatusPieProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col">
      <div className="mb-2">
        <h3 className="font-semibold text-gray-900">Job Types</h3>
        <p className="text-sm text-gray-500 mt-0.5">Completed work, last 90 days</p>
      </div>
      <div className="flex-1 h-52 mt-2">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-500">
            No completed jobs yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} cx="40%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number, _name, item) => [`${v}% · ${item.payload.count} jobs`, '']}
                contentStyle={{ borderRadius: 10, border: '1px solid #D1D5DB', fontSize: 14 }}
              />
              <Legend
                layout="vertical"
                verticalAlign="middle"
                align="right"
                iconType="circle"
                iconSize={8}
                formatter={value => <span style={{ fontSize: 14, color: '#374151' }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
