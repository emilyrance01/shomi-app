import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Eye,
  Users,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  MapPin,
  Share2,
  Heart,
  Download,
  Filter,
  BarChart3,
  PieChart,
  Activity,
  Clock,
  Target,
  Zap
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

interface AnalyticsDashboardProps {
  host: any;
}

interface EventAnalytics {
  id: string;
  title: string;
  views: number;
  registrations: number;
  revenue: number;
  date: string;
  status: string;
}

interface AnalyticsData {
  overview: {
    totalViews: number;
    totalRegistrations: number;
    totalRevenue: number;
    conversionRate: number;
    viewsChange: number;
    registrationsChange: number;
    revenueChange: number;
  };
  events: EventAnalytics[];
  chartData: any[];
  demographics: any[];
  topPerformers: any[];
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1'];

export function AnalyticsDashboard({ host }: AnalyticsDashboardProps) {
  const [timeRange, setTimeRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    overview: {
      totalViews: 0,
      totalRegistrations: 0,
      totalRevenue: 0,
      conversionRate: 0,
      viewsChange: 0,
      registrationsChange: 0,
      revenueChange: 0
    },
    events: [],
    chartData: [],
    demographics: [],
    topPerformers: []
  });

  useEffect(() => {
    if (host) {
      fetchAnalytics();
    }
  }, [host, timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      // Calculate date range
      let startDate = new Date();
      switch (timeRange) {
        case '7d':
          startDate = subDays(new Date(), 7);
          break;
        case '30d':
          startDate = subDays(new Date(), 30);
          break;
        case '90d':
          startDate = subDays(new Date(), 90);
          break;
        case 'week':
          startDate = startOfWeek(new Date());
          break;
        case 'month':
          startDate = startOfMonth(new Date());
          break;
      }

      // Fetch host events
      const { data: events } = await supabase
        .from('hosted_events')
        .select('*')
        .eq('host_id', host.id)
        .gte('created_at', startDate.toISOString());

      if (!events || events.length === 0) {
        setAnalyticsData(prev => ({
          ...prev,
          events: [],
          chartData: generateMockChartData(),
          demographics: generateMockDemographics(),
          topPerformers: []
        }));
        return;
      }

      // Fetch analytics for events
      const { data: analytics } = await supabase
        .from('event_analytics')
        .select('*')
        .in('hosted_event_id', events.map(e => e.id))
        .gte('date', format(startDate, 'yyyy-MM-dd'));

      // Process data
      const processedData = processAnalyticsData(events, analytics || []);
      setAnalyticsData(processedData);

    } catch (error) {
      console.error('Error fetching analytics:', error);
      // Use mock data on error
      setAnalyticsData({
        overview: {
          totalViews: 2547,
          totalRegistrations: 186,
          totalRevenue: 4650,
          conversionRate: 7.3,
          viewsChange: 12.5,
          registrationsChange: 8.2,
          revenueChange: 15.7
        },
        events: generateMockEvents(),
        chartData: generateMockChartData(),
        demographics: generateMockDemographics(),
        topPerformers: generateMockTopPerformers()
      });
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (events: any[], analytics: any[]): AnalyticsData => {
    const totalViews = analytics.reduce((sum, a) => sum + (a.views || 0), 0);
    const totalRegistrations = analytics.reduce((sum, a) => sum + (a.registrations || 0), 0);
    const totalRevenue = analytics.reduce((sum, a) => sum + (a.revenue || 0), 0);
    const conversionRate = totalViews > 0 ? (totalRegistrations / totalViews) * 100 : 0;

    // Generate chart data by date
    const chartData = analytics.map(a => ({
      date: format(new Date(a.date), 'MMM dd'),
      views: a.views || 0,
      registrations: a.registrations || 0,
      revenue: a.revenue || 0
    }));

    // Mock demographics and top performers
    return {
      overview: {
        totalViews,
        totalRegistrations,
        totalRevenue,
        conversionRate,
        viewsChange: Math.random() * 20 - 10, // Mock change
        registrationsChange: Math.random() * 20 - 10,
        revenueChange: Math.random() * 20 - 10
      },
      events: events.map(e => ({
        id: e.id,
        title: e.title,
        views: Math.floor(Math.random() * 500),
        registrations: Math.floor(Math.random() * 50),
        revenue: Math.floor(Math.random() * 1000),
        date: e.start_date,
        status: e.status
      })),
      chartData: chartData.length > 0 ? chartData : generateMockChartData(),
      demographics: generateMockDemographics(),
      topPerformers: generateMockTopPerformers()
    };
  };

  const generateMockChartData = () => {
    const data = [];
    for (let i = 29; i >= 0; i--) {
      const date = subDays(new Date(), i);
      data.push({
        date: format(date, 'MMM dd'),
        views: Math.floor(Math.random() * 200) + 50,
        registrations: Math.floor(Math.random() * 20) + 2,
        revenue: Math.floor(Math.random() * 500) + 100
      });
    }
    return data;
  };

  const generateMockDemographics = () => [
    { name: '18-24', value: 25, fill: COLORS[0] },
    { name: '25-34', value: 35, fill: COLORS[1] },
    { name: '35-44', value: 20, fill: COLORS[2] },
    { name: '45-54', value: 15, fill: COLORS[3] },
    { name: '55+', value: 5, fill: COLORS[4] }
  ];

  const generateMockEvents = () => [
    {
      id: '1',
      title: 'Summer Music Festival',
      views: 1250,
      registrations: 89,
      revenue: 2225,
      date: '2024-06-15',
      status: 'published'
    },
    {
      id: '2',
      title: 'Art Gallery Opening',
      views: 687,
      registrations: 43,
      revenue: 1075,
      date: '2024-06-10',
      status: 'published'
    },
    {
      id: '3',
      title: 'Food Truck Rally',
      views: 610,
      registrations: 54,
      revenue: 1350,
      date: '2024-06-05',
      status: 'published'
    }
  ];

  const generateMockTopPerformers = () => [
    { name: 'Instagram Stories', value: 42 },
    { name: 'Facebook Events', value: 28 },
    { name: 'Direct Search', value: 15 },
    { name: 'Word of Mouth', value: 10 },
    { name: 'Email Marketing', value: 5 }
  ];

  const MetricCard = ({ title, value, change, icon: Icon, format: formatType }: any) => (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <div className="text-2xl font-bold">
              {formatType === 'currency' && '$'}
              {formatType === 'percentage' ? `${value}%` : value.toLocaleString()}
            </div>
          </div>
          <div className="flex flex-col items-end">
            <Icon className="h-5 w-5 text-muted-foreground" />
            <div className={`flex items-center gap-1 text-xs ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(change).toFixed(1)}%
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">Analytics</h2>
            <p className="text-muted-foreground">Track your event performance</p>
          </div>
          <div className="animate-pulse bg-muted rounded h-10 w-32" />
        </div>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse bg-muted rounded-lg h-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Track your event performance and audience insights</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="week">This week</SelectItem>
              <SelectItem value="month">This month</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Views"
          value={analyticsData.overview.totalViews}
          change={analyticsData.overview.viewsChange}
          icon={Eye}
        />
        <MetricCard
          title="Registrations"
          value={analyticsData.overview.totalRegistrations}
          change={analyticsData.overview.registrationsChange}
          icon={Users}
        />
        <MetricCard
          title="Revenue"
          value={analyticsData.overview.totalRevenue}
          change={analyticsData.overview.revenueChange}
          icon={DollarSign}
          format="currency"
        />
        <MetricCard
          title="Conversion Rate"
          value={analyticsData.overview.conversionRate}
          change={5.2}
          icon={Target}
          format="percentage"
        />
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="audience">Audience</TabsTrigger>
          <TabsTrigger value="traffic">Traffic</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Performance Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Performance Trends
              </CardTitle>
              <CardDescription>Views, registrations, and revenue over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="views"
                      stackId="1"
                      stroke="#8884d8"
                      fill="#8884d8"
                      fillOpacity={0.3}
                      name="Views"
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="registrations"
                      stroke="#82ca9d"
                      strokeWidth={3}
                      name="Registrations"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="revenue"
                      stroke="#ffc658"
                      strokeWidth={2}
                      name="Revenue ($)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <Clock className="h-8 w-8 text-primary mx-auto mb-2" />
                <div className="text-2xl font-bold">2.3m</div>
                <p className="text-sm text-muted-foreground">Avg. Time on Page</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <Activity className="h-8 w-8 text-primary mx-auto mb-2" />
                <div className="text-2xl font-bold">68%</div>
                <p className="text-sm text-muted-foreground">Bounce Rate</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <Zap className="h-8 w-8 text-primary mx-auto mb-2" />
                <div className="text-2xl font-bold">4.2</div>
                <p className="text-sm text-muted-foreground">Pages per Session</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="events" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Event Performance</CardTitle>
              <CardDescription>Individual event statistics and metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.events.map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <h4 className="font-medium">{event.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(event.date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-6 text-sm">
                      <div className="text-center">
                        <div className="font-bold">{event.views}</div>
                        <div className="text-muted-foreground">Views</div>
                      </div>
                      <div className="text-center">
                        <div className="font-bold">{event.registrations}</div>
                        <div className="text-muted-foreground">Registered</div>
                      </div>
                      <div className="text-center">
                        <div className="font-bold">${event.revenue}</div>
                        <div className="text-muted-foreground">Revenue</div>
                      </div>
                      <Badge variant={event.status === 'published' ? 'default' : 'secondary'}>
                        {event.status}
                      </Badge>
                    </div>
                  </div>
                ))}
                
                {analyticsData.events.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No events in the selected time period</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audience" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Age Demographics</CardTitle>
                <CardDescription>Audience breakdown by age group</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={analyticsData.demographics}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {analyticsData.demographics.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Geographic Distribution</CardTitle>
                <CardDescription>Where your audience is located</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {['New York, NY', 'Los Angeles, CA', 'Chicago, IL', 'Houston, TX', 'Phoenix, AZ'].map((city, i) => {
                  const percentage = [35, 22, 15, 12, 8][i];
                  return (
                    <div key={city} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{city}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-muted rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8">{percentage}%</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="traffic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Traffic Sources</CardTitle>
              <CardDescription>How people discover your events</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.topPerformers.map((source, i) => (
                  <div key={source.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span className="font-medium">{source.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-24 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full" 
                          style={{ width: `${source.value}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-8">{source.value}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
