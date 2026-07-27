'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

interface Subject {
  id: string;
  name: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function SubjectsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [name, setName] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['subjects', search, showArchived],
    queryFn: () =>
      api.get<{ data: Subject[]; meta: { total: number } }>(
        `/subjects?search=${search}&archived=${showArchived}`,
      ),
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string }) => api.post('/subjects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setDialogOpen(false);
      setName('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.patch(`/subjects/${id}`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setDialogOpen(false);
      setName('');
      setEditingSubject(null);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/subjects/${id}/archive`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subjects'] }),
  });

  const unarchiveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/subjects/${id}/unarchive`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subjects'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/subjects/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subjects'] }),
  });

  const openCreate = () => {
    setEditingSubject(null);
    setName('');
    setDialogOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setName(subject.name);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSubject) {
      updateMutation.mutate({ id: editingSubject.id, name });
    } else {
      createMutation.mutate({ name });
    }
  };

  const subjects = data?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('nav.subjects')}</h1>
        <Button onClick={openCreate}>{t('common.create')}</Button>
      </div>

      <div className="flex gap-4 items-center">
        <Input
          placeholder={t('common.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Button
          variant={showArchived ? 'default' : 'outline'}
          onClick={() => setShowArchived(!showArchived)}
        >
          {t('subjects.showArchived')}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {subjects.length} {t('subjects.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>{t('common.loading')}</p>
          ) : subjects.length === 0 ? (
            <p className="text-muted-foreground">{t('common.noData')}</p>
          ) : (
            <div className="space-y-2">
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <p className="font-medium">{subject.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t('common.createdAt')}: {new Date(subject.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={subject.archivedAt ? 'destructive' : 'default'}>
                      {subject.archivedAt ? t('subjects.archived') : t('subjects.active')}
                    </Badge>
                    <Button variant="outline" size="sm" onClick={() => openEdit(subject)}>
                      {t('common.edit')}
                    </Button>
                    {subject.archivedAt ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => unarchiveMutation.mutate(subject.id)}
                      >
                        {t('subjects.unarchive')}
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => archiveMutation.mutate(subject.id)}
                      >
                        {t('subjects.archive')}
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm(t('common.confirmDelete'))) {
                          deleteMutation.mutate(subject.id);
                        }
                      }}
                    >
                      {t('common.delete')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { setName(''); setEditingSubject(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSubject ? t('common.edit') : t('common.create')} {t('nav.subjects')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>{t('subjects.name')}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('subjects.namePlaceholder')}
                required
                minLength={2}
                maxLength={200}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingSubject ? t('common.save') : t('common.create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
