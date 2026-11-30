'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/app-layout';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentFilter, setCurrentFilter] = useState('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/proxy/tasks');
      const data = await response.json();

      // Handle different response formats
      let tasksData: Task[] = [];
      if (Array.isArray(data)) {
        tasksData = data;
      } else if (data && Array.isArray(data.data)) {
        tasksData = data.data;
      } else if (data && data.error) {
        console.error('API error:', data.error);
        tasksData = [];
      }

      setTasks(tasksData);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      setTasks([]); // Set empty array on error
    }
  };

  useEffect(() => {
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFilter]);

  const addTask = async () => {
    if (!newTaskTitle.trim()) return;

    try {
      await fetch('/api/proxy/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          description: '',
          priority: 'medium',
        }),
      });

      setNewTaskTitle('');
      fetchTasks();
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      await fetch(`/api/proxy/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchTasks();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-[#ef4444] text-white';
      case 'medium': return 'bg-[#f59e0b] text-white';
      case 'low': return 'bg-[#10b981] text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-[#10b981] text-white';
      case 'in-progress': return 'bg-[#135bec] text-white';
      case 'pending': return 'bg-slate-500 text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  const filteredTasks = currentFilter === 'all'
    ? tasks
    : tasks.filter(t => t.status === currentFilter);

  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <AppLayout title="Task Matrix" subtitle="TASK_MANAGEMENT">
      <div className="p-8 space-y-6">
        {/* Add Task */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#135bec]">add_task</span>
            <h3 className="font-mono text-sm font-bold uppercase tracking-tight">New Task</h3>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              className="input flex-1"
              placeholder="Enter task title..."
            />
            <button onClick={addTask} className="bg-[#135bec] hover:bg-[#135bec]/80 text-white font-mono px-4 py-2 rounded-lg font-medium">
              <span className="material-symbols-outlined">add</span>
            </button>
          </div>
        </div>

        {/* Task Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card border-l-4 border-l-[#f59e0b]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Pending</p>
            <h4 className="text-3xl font-bold font-mono text-white">{pendingCount}</h4>
          </div>
          <div className="card border-l-4 border-l-[#135bec]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">In Progress</p>
            <h4 className="text-3xl font-bold font-mono text-white">{inProgressCount}</h4>
          </div>
          <div className="card border-l-4 border-l-[#10b981]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Completed</p>
            <h4 className="text-3xl font-bold font-mono text-white">{completedCount}</h4>
          </div>
        </div>

        {/* Tasks List */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-black/40">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#135bec]">checklist</span>
              <h3 className="text-[#135bec] font-mono text-xs font-bold uppercase tracking-widest">All Tasks</h3>
            </div>
          </div>

          {/* Tabs */}
          <div className="p-4">
            <div className="flex gap-2 mb-4">
              <button
                className={`tab-button ${currentFilter === 'all' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('all')}
              >
                All ({tasks.length})
              </button>
              <button
                className={`tab-button ${currentFilter === 'pending' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('pending')}
              >
                Pending ({pendingCount})
              </button>
              <button
                className={`tab-button ${currentFilter === 'in-progress' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('in-progress')}
              >
                In Progress ({inProgressCount})
              </button>
              <button
                className={`tab-button ${currentFilter === 'completed' ? 'active' : ''}`}
                onClick={() => setCurrentFilter('completed')}
              >
                Completed ({completedCount})
              </button>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {filteredTasks.length === 0 ? (
                <div className="text-center py-8">
                  <span className="material-symbols-outlined text-slate-600 text-4xl mb-2">checklist</span>
                  <p className="text-slate-500 font-mono text-xs">No tasks found</p>
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <div key={task.id} className="card p-4 border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-mono text-sm font-semibold text-white mb-1 truncate">{task.title}</h4>
                        <p className="text-[10px] font-mono text-slate-400 mb-2 line-clamp-2">{task.description}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`badge ${getPriorityColor(task.priority)}`}>{task.priority}</span>
                          <span className={`badge ${getStatusColor(task.status)}`}>{task.status}</span>
                          {task.dueDate && (
                            <span className="text-[10px] font-mono text-slate-500">Due: {new Date(task.dueDate).toISOString().split('T')[0]}</span>
                          )}
                        </div>
                      </div>
                      {task.status !== 'completed' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, task.status === 'pending' ? 'in-progress' : 'completed')}
                          className="h-8 px-2 hover:bg-[#10b981]/20 hover:text-[#10b981] rounded transition-colors"
                          title={task.status === 'pending' ? 'Start Task' : 'Complete Task'}
                        >
                          <span className="material-symbols-outlined text-lg">
                            {task.status === 'pending' ? 'play_arrow' : 'check_circle'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
