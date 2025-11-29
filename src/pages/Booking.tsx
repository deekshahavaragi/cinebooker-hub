import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import { Armchair, CheckCircle2 } from "lucide-react";

interface Showtime {
  id: string;
  show_date: string;
  show_time: string;
  price: number;
  available_seats: number;
  movie: {
    title: string;
    poster_url: string | null;
  };
  theater: {
    name: string;
    location: string;
    city: string;
    total_seats: number;
  };
}

export default function Booking() {
  const { showtimeId } = useParams<{ showtimeId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showtime, setShowtime] = useState<Showtime | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }
    if (showtimeId) {
      fetchShowtime();
    }
  }, [showtimeId, user]);

  const fetchShowtime = async () => {
    const { data, error } = await supabase
      .from("showtimes")
      .select(`
        *,
        movie:movies(title, poster_url),
        theater:theaters(name, location, city, total_seats)
      `)
      .eq("id", showtimeId)
      .single();

    if (!error && data) {
      setShowtime(data as any);
    }
    setLoading(false);
  };

  const generateSeats = () => {
    if (!showtime) return [];
    const rows = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const seatsPerRow = Math.ceil(showtime.theater.total_seats / rows.length);
    const seats = [];

    for (const row of rows) {
      for (let i = 1; i <= seatsPerRow; i++) {
        if (seats.length < showtime.theater.total_seats) {
          seats.push(`${row}${i}`);
        }
      }
    }
    return seats;
  };

  const toggleSeat = (seat: string) => {
    setSelectedSeats((prev) =>
      prev.includes(seat) ? prev.filter((s) => s !== seat) : [...prev, seat]
    );
  };

  const handleBooking = async () => {
    if (selectedSeats.length === 0) {
      toast.error("Please select at least one seat");
      return;
    }

    if (!user || !showtime) return;

    setBooking(true);

    const totalPrice = selectedSeats.length * showtime.price;

    const { error } = await supabase.from("bookings").insert({
      user_id: user.id,
      showtime_id: showtime.id,
      seats: selectedSeats,
      total_price: totalPrice,
      booking_status: "confirmed",
      payment_status: "completed",
    });

    setBooking(false);

    if (error) {
      toast.error("Failed to book tickets. Please try again.");
    } else {
      toast.success("Booking confirmed! Check your bookings.");
      navigate("/my-bookings");
    }
  };

  if (loading || !showtime) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  const seats = generateSeats();
  const totalPrice = selectedSeats.length * showtime.price;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="card-elevated">
              <CardHeader>
                <CardTitle>Select Your Seats</CardTitle>
                <p className="text-muted-foreground">
                  {showtime.theater.name} - {showtime.theater.city}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex justify-center">
                  <div className="w-full max-w-2xl h-4 bg-accent rounded-lg flex items-center justify-center text-xs font-bold text-accent-foreground">
                    SCREEN
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {["A", "B", "C", "D", "E", "F", "G", "H"].map((row) => (
                    <div key={row} className="flex items-center gap-2">
                      <span className="w-8 text-center font-bold text-muted-foreground">
                        {row}
                      </span>
                      <div className="flex gap-2 flex-wrap">
                        {seats
                          .filter((seat) => seat.startsWith(row))
                          .map((seat) => {
                            const isSelected = selectedSeats.includes(seat);
                            return (
                              <button
                                key={seat}
                                onClick={() => toggleSeat(seat)}
                                className={`w-8 h-8 rounded text-xs font-medium transition-all ${
                                  isSelected
                                    ? "bg-primary text-primary-foreground glow"
                                    : "bg-secondary hover:bg-secondary/80"
                                }`}
                              >
                                <Armchair className="w-4 h-4 mx-auto" />
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-center gap-6 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-secondary rounded" />
                    <span>Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary rounded glow" />
                    <span>Selected</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-20 card-elevated">
              <CardHeader>
                <CardTitle>Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {showtime.movie.poster_url && (
                  <img
                    src={showtime.movie.poster_url}
                    alt={showtime.movie.title}
                    className="w-full aspect-[2/3] object-cover rounded-lg"
                  />
                )}
                <div>
                  <h3 className="font-bold text-lg">{showtime.movie.title}</h3>
                  <p className="text-muted-foreground text-sm">
                    {new Date(showtime.show_date).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {showtime.show_time.slice(0, 5)}
                  </p>
                </div>

                {selectedSeats.length > 0 && (
                  <div>
                    <p className="font-medium mb-2">Selected Seats:</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedSeats.map((seat) => (
                        <Badge key={seat}>{seat}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-border pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span>Seats ({selectedSeats.length})</span>
                    <span>₹{selectedSeats.length * showtime.price}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>₹{totalPrice}</span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleBooking}
                  disabled={selectedSeats.length === 0 || booking}
                >
                  {booking ? "Processing..." : "Confirm Booking"}
                  <CheckCircle2 className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}